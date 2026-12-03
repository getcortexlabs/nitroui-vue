internal import NitroModules

final class HybridFieldLabel: HybridFieldLabelSpec {
  func caption(title: String) throws -> String {
    return "Swift · " + title
  }
}
