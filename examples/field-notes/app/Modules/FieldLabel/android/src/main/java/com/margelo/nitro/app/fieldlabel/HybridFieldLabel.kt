package com.margelo.nitro.app.fieldlabel

class HybridFieldLabel : HybridFieldLabelSpec() {
  override fun caption(title: String): String = "Kotlin · " + title

  companion object : HybridFieldLabelSpec.Companion {
    override fun constructor() = HybridFieldLabel()
  }
}
