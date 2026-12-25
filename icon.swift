import AppKit

let dir = URL(fileURLWithPath: CommandLine.arguments[1])
let logo = NSImage(contentsOfFile: "ui/logo.svg")!
for size in [16, 32, 128, 256, 512] {
  for scale in [1, 2] {
    let px = size * scale
    let bmp = NSBitmapImageRep(
      bitmapDataPlanes: nil, pixelsWide: px, pixelsHigh: px, bitsPerSample: 8, samplesPerPixel: 4,
      hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: bmp)
    let s = Double(px)
    NSColor(red: 0.035, green: 0.18, blue: 0.155, alpha: 1).setFill()
    NSBezierPath(
      roundedRect: NSRect(x: s * 0.05, y: s * 0.05, width: s * 0.9, height: s * 0.9),
      xRadius: s * 0.2, yRadius: s * 0.2
    ).fill()
    logo.draw(in: NSRect(x: s * 0.2, y: s * 0.22, width: s * 0.6, height: s * 0.6))
    let file = "icon_\(size)x\(size)" + (scale == 2 ? "@2x" : "") + ".png"
    try bmp.representation(using: .png, properties: [:])!.write(
      to: dir.appendingPathComponent(file))
  }
}
