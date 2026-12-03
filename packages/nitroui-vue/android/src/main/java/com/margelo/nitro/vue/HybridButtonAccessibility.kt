package com.margelo.nitro.vue

import android.view.View
import android.view.accessibility.AccessibilityNodeInfo
import android.widget.Button
import com.margelo.nitro.core.Callback
import com.margelo.nitro.renderer.HybridViewSpec
import com.margelo.nitro.renderer.NativeView

class HybridButtonAccessibility : HybridButtonAccessibilitySpec() {
  private var host: View? = null
  private var oldFocusable = View.NOT_FOCUSABLE
  private var oldImportance = View.IMPORTANT_FOR_ACCESSIBILITY_AUTO
  private var oldDescription: CharSequence? = null
  private var oldEnabled = true
  private val semantics = object : View.AccessibilityDelegate() {
    override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
      super.onInitializeAccessibilityNodeInfo(host, info)
      info.className = Button::class.java.name
    }
  }

  override fun attach(view: HybridViewSpec, label: String, enabled: Boolean, activate: Callback<() -> Unit>) {
    val target = (view as NativeView).nativeState.view
    if (target !== host) {
      clear()
      host = target
      oldFocusable = target.focusable
      oldImportance = target.importantForAccessibility
      oldDescription = target.contentDescription
      oldEnabled = target.isEnabled
      target.accessibilityDelegate = semantics
      target.importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_YES
      target.isFocusable = true
    }
    target.contentDescription = label
    target.isEnabled = enabled
    // Keyboard and accessibility performClick reach the renderer's existing tap listener.
  }

  override fun clear() {
    host?.let {
      it.accessibilityDelegate = null
      it.focusable = oldFocusable
      it.importantForAccessibility = oldImportance
      it.contentDescription = oldDescription
      it.isEnabled = oldEnabled
    }
    host = null
  }

  companion object : HybridButtonAccessibilitySpec.Companion {
    override fun constructor() = HybridButtonAccessibility()
  }
}
