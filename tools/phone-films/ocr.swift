// Words on pictures with their boxes, by the Mac's own text reader. usage: ocr a.png b.png … -> one JSON line per picture
import Vision
import ImageIO
import Foundation
let paths = Array(CommandLine.arguments.dropFirst())
let lock = NSLock()
DispatchQueue.concurrentPerform(iterations: min(3, paths.count)) { k in
  for i in stride(from: k, to: paths.count, by: min(3, paths.count)) {
    let p = paths[i]
    guard let s = CGImageSourceCreateWithURL(URL(fileURLWithPath: p) as CFURL, nil), let im = CGImageSourceCreateImageAtIndex(s, 0, nil) else { FileHandle.standardError.write("can't read \(p)\n".data(using: .utf8)!); exit(2) }
    let r = VNRecognizeTextRequest(); r.recognitionLevel = .accurate; r.usesLanguageCorrection = false; r.minimumTextHeight = 0.004
    do { try VNImageRequestHandler(cgImage: im, options: [:]).perform([r]) } catch { FileHandle.standardError.write("\(p): \(error)\n".data(using: .utf8)!); exit(3) }
    let W = Double(im.width), H = Double(im.height)
    let out = (r.results ?? []).map { o -> [Any] in let b = o.boundingBox; return [o.topCandidates(1)[0].string, b.origin.x*W, (1-b.origin.y-b.height)*H, b.width*W, b.height*H] }
    let j = try! JSONSerialization.data(withJSONObject: ["file": p, "words": out])
    lock.lock(); print(String(data: j, encoding: .utf8)!); lock.unlock()
  }
}
