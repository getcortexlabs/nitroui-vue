internal import Darwin
internal import Foundation
internal import UIKit
internal import NitroModules

final class HybridListProbe: HybridListProbeSpec {
  private weak var list: UICollectionView?

  func memoryKiB() throws -> Double {
    var info = mach_task_basic_info()
    var count = mach_msg_type_number_t(MemoryLayout.size(ofValue: info) / MemoryLayout<integer_t>.size)
    let status = withUnsafeMutablePointer(to: &info) {
      $0.withMemoryRebound(to: integer_t.self, capacity: Int(count)) {
        task_info(mach_task_self_, task_flavor_t(MACH_TASK_BASIC_INFO), $0, &count)
      }
    }
    guard status == KERN_SUCCESS else { throw NSError(domain: NSMachErrorDomain, code: Int(status)) }
    return Double(info.resident_size) / 1024
  }

  private var window: UIWindow? {
    UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
  }

  func refreshHz() throws -> Double { Double(window?.windowScene?.screen.maximumFramesPerSecond ?? 0) }

  func scroll(points: Double) throws {
    func findList(_ view: UIView) -> UICollectionView? {
      if let found = view as? UICollectionView { return found }
      for child in view.subviews {
        if let found = findList(child) { return found }
      }
      return nil
    }
    if list?.window == nil { list = window.flatMap(findList) }
    guard let list else { throw NSError(domain: "ListProbe", code: 1) }
    list.setContentOffset(CGPoint(x: 0, y: max(0, list.contentOffset.y + points)), animated: false)
  }

  func loadedImages() throws -> Double {
    func count(_ view: UIView) -> Int {
      if let image = view as? UIImageView { return image.image == nil ? 0 : 1 }
      return view.subviews.reduce(0) { $0 + count($1) }
    }
    return Double(list?.visibleCells.reduce(0) { $0 + count($1.contentView) } ?? 0)
  }

  func save(json: String) throws {
    let directory = try FileManager.default.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
    try json.write(to: directory.appendingPathComponent("samples.json"), atomically: true, encoding: .utf8)
  }
}
