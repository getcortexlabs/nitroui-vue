internal import UIKit
internal import NitroModules
internal import NitroUIRenderer

// The container's tap recognizer handles touch. UIKit owns the semantic button's
// keyboard and assistive activation without adding a second touch target.
private final class SemanticButton: UIButton {
  override func point(inside point: CGPoint, with event: UIEvent?) -> Bool {
    event?.type == .touches ? false : super.point(inside: point, with: event)
  }

  override func accessibilityActivate() -> Bool {
    guard isEnabled else { return false }
    sendActions(for: .primaryActionTriggered)
    return true
  }
}

final class HybridButtonAccessibility: HybridButtonAccessibilitySpec {
  private weak var host: UIView?
  private var button: SemanticButton?
  private var previousElements: [Any]?
  private var activate: (any Callback<(), Void>)?

  func attach(view: any HybridViewSpec, label: String, enabled: Bool, activate: any Callback<(), Void>) throws {
    let container: UIView = view.view
    if host !== container {
      try clear()
      host = container
      previousElements = container.accessibilityElements
      let control = SemanticButton(type: .custom)
      control.frame = container.bounds
      control.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      control.addAction(UIAction { [weak self] _ in
        guard let self, self.button?.isEnabled == true else { return }
        try? self.activate?.callSync(())
      }, for: .primaryActionTriggered)
      container.addSubview(control)
      container.accessibilityElements = [control]
      button = control
    }
    self.activate = activate
    button?.accessibilityLabel = label
    button?.isEnabled = enabled
  }

  func clear() throws {
    host?.accessibilityElements = previousElements
    button?.removeFromSuperview()
    button = nil
    activate = nil
    previousElements = nil
    host = nil
  }
}
