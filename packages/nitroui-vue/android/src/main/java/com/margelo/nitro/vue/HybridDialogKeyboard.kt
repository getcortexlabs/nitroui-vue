package com.margelo.nitro.vue

import android.os.Build
import android.os.CancellationSignal
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.view.View
import android.view.ViewGroup
import android.view.Window
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsAnimationCompat
import androidx.core.view.WindowInsetsAnimationControlListenerCompat
import androidx.core.view.WindowInsetsAnimationControllerCompat
import androidx.core.view.WindowInsetsCompat
import androidx.fragment.app.DialogFragment
import androidx.fragment.app.FragmentManager
import com.margelo.nitro.core.Promise
import com.margelo.nitro.core.resolve
import com.margelo.nitro.renderer.AndroidHost
import com.margelo.nitro.renderer.HybridKeyboard
import com.margelo.nitro.renderer.KeyboardDismissOptions

class HybridDialogKeyboard : HybridDialogKeyboardSpec() {
  companion object : HybridDialogKeyboardSpec.Companion {
    private val pending = mutableMapOf<Window, Dismissal>()

    private fun focusedDialog(manager: FragmentManager): Window? {
      for (fragment in manager.fragments.asReversed()) {
        if (!fragment.isAdded) continue
        focusedDialog(fragment.childFragmentManager)?.let { return it }
        val window = (fragment as? DialogFragment)?.dialog?.window
        if (window?.decorView?.hasWindowFocus() == true) return window
      }
      return null
    }

    override fun dismiss(animated: Boolean, keepFocus: Boolean): Promise<Unit> {
      val activity = runCatching { AndroidHost.activity }.getOrNull()
      val dialog = activity?.let { focusedDialog(it.supportFragmentManager) }
        ?: return HybridKeyboard.dismiss(KeyboardDismissOptions(animated, keepFocus))
      val existing = pending[dialog]
      val request = existing ?: Dismissal(dialog) { pending.remove(dialog) }
      val result = request.add(keepFocus)
      if (existing == null) {
        pending[dialog] = request
        request.start(animated)
      }
      return result
    }
  }
}

private class Dismissal(private val window: Window, private val onFinished: () -> Unit) : Runnable {
  private val view = window.decorView
  private val handler = Handler(Looper.getMainLooper())
  private val observer = View(view.context)
  private val animations = mutableSetOf<WindowInsetsAnimationCompat>()
  private val ime = WindowInsetsCompat.Type.ime()
  private val controller = WindowCompat.getInsetsController(window, view)
  private val deadline = SystemClock.uptimeMillis() + 5000
  private val waiters = mutableListOf<Promise<Unit>>()
  private var clear: View? = null
  private var control: CancellationSignal? = null

  fun add(keepFocus: Boolean): Promise<Unit> {
    if (!keepFocus) clear = window.currentFocus?.takeIf { it.onCheckIsTextEditor() }
    return Promise<Unit>().also { waiters.add(it) }
  }

  fun start(animated: Boolean) {
    if (ViewCompat.getRootWindowInsets(view)?.isVisible(ime) == true) {
      // Observe the dialog without changing the insets callback on its content.
      val content = window.findViewById<ViewGroup>(android.R.id.content)
      ViewCompat.setWindowInsetsAnimationCallback(observer, object : WindowInsetsAnimationCompat.Callback(DISPATCH_MODE_CONTINUE_ON_SUBTREE) {
        override fun onPrepare(animation: WindowInsetsAnimationCompat) {
          if (animation.typeMask and ime != 0) animations.add(animation)
        }
        override fun onProgress(insets: WindowInsetsCompat, runningAnimations: MutableList<WindowInsetsAnimationCompat>) = insets
        override fun onEnd(animation: WindowInsetsAnimationCompat) { animations.remove(animation) }
      })
      content.addView(observer, 0, ViewGroup.LayoutParams(0, 0))
      if (animated || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
        controller.hide(ime)
      } else {
        val signal = CancellationSignal()
        control = signal
        controller.controlWindowInsetsAnimation(ime, -1L, null, signal,
          object : WindowInsetsAnimationControlListenerCompat {
            override fun onReady(controller: WindowInsetsAnimationControllerCompat, types: Int) {
              if (control === signal) controller.finish(false)
            }
            override fun onFinished(controller: WindowInsetsAnimationControllerCompat) { control = null }
            override fun onCancelled(controller: WindowInsetsAnimationControllerCompat?) {
              if (control !== signal) return
              control = null
              if (view.hasWindowFocus()) this@Dismissal.controller.hide(ime)
            }
          })
      }
    }
    run()
  }

  override fun run() {
    val error = when {
      !view.isAttachedToWindow || !view.hasWindowFocus() -> "The dialog lost focus during keyboard dismissal."
      control == null && animations.isEmpty() && ViewCompat.getRootWindowInsets(view)?.isVisible(ime) == false -> null
      SystemClock.uptimeMillis() >= deadline -> "The dialog keyboard did not finish dismissing."
      else -> {
        // A handler callback also runs if the dialog detaches between frames.
        handler.postDelayed(this, 16)
        return
      }
    }
    val signal = control
    control = null
    signal?.cancel()
    (observer.parent as? ViewGroup)?.removeView(observer)
    onFinished()
    if (error == null && clear?.isFocused == true) clear?.clearFocus()
    for (waiter in waiters) {
      if (error == null) waiter.resolve() else waiter.reject(IllegalStateException(error))
    }
  }
}
