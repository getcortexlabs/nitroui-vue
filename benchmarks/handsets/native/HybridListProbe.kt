package com.margelo.nitro.app.listprobe

import android.os.Debug
import android.view.View
import android.view.ViewGroup
import android.widget.ImageView
import androidx.recyclerview.widget.RecyclerView
import com.margelo.nitro.renderer.AndroidHost
import java.io.File
import java.lang.ref.WeakReference
import kotlin.math.roundToInt

class HybridListProbe : HybridListProbeSpec() {
  private var list = WeakReference<RecyclerView>(null)

  override fun memoryKiB() = Debug.getPss().toDouble()
  override fun refreshHz() = AndroidHost.activity.window.decorView.display.refreshRate.toDouble()

  private fun findList(view: View): RecyclerView? {
    if (view is RecyclerView) return view
    if (view is ViewGroup) for (index in 0 until view.childCount) {
      findList(view.getChildAt(index))?.let { return it }
    }
    return null
  }

  override fun scroll(points: Double) {
    val target = list.get()?.takeIf { it.isAttachedToWindow }
      ?: checkNotNull(findList(AndroidHost.activity.window.decorView)).also { list = WeakReference(it) }
    target.scrollBy(0, (points * target.resources.displayMetrics.density).roundToInt())
  }

  override fun loadedImages(): Double {
    fun count(view: View): Int = when (view) {
      is ImageView -> if (view.drawable == null) 0 else 1
      is ViewGroup -> (0 until view.childCount).sumOf { count(view.getChildAt(it)) }
      else -> 0
    }
    return list.get()?.let { count(it).toDouble() } ?: 0.0
  }

  override fun save(json: String) {
    File(AndroidHost.activity.getExternalFilesDir(null), "samples.json").writeText(json)
  }

  companion object : HybridListProbeSpec.Companion {
    override fun constructor() = HybridListProbe()
  }
}
