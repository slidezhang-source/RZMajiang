#!/usr/bin/env swift

import CoreGraphics
import Foundation
import ImageIO

private struct PixelRect {
    let x: Int
    let y: Int
    let width: Int
    let height: Int

    var cgRect: CGRect {
        CGRect(x: x, y: y, width: width, height: height)
    }
}

private let expectedSourceSize = CGSize(width: 1684, height: 934)

// These rectangles follow the visible outer border of every tile in the
// approved source atlas. Its generated tile frames are not perfectly uniform,
// so every resource keeps its own native cropped dimensions. No scaling or
// generative redraw is performed.
private let xBoundsByRow: [[ClosedRange<Int>]] = [
    [57...199, 225...365, 392...533, 563...713, 742...886, 916...1071, 1098...1245, 1272...1421, 1453...1608],
    [57...198, 225...365, 392...533, 562...713, 742...886, 916...1068, 1098...1245, 1272...1420, 1453...1608],
    [57...198, 225...365, 392...533, 563...713, 742...886, 916...1068, 1098...1245, 1272...1420, 1453...1608],
    [57...198, 226...365, 392...533, 563...713, 742...886, 916...1068, 1097...1245, 1272...1420],
    [57...198, 225...365, 392...533, 563...713, 742...886, 916...1068, 1098...1245, 1272...1420],
]

private let yBounds: [ClosedRange<Int>] = [
    29...216,
    227...408,
    417...581,
    589...733,
    743...916,
]

private let tileNamesByRow: [[String]] = [
    (1...9).map { "\($0)tong" },
    (1...9).map { "\($0)tiao" },
    (1...9).map { "\($0)wan" },
    ["dong", "nan", "xi", "bei", "zhong", "fa", "bai", "back"],
    ["chun", "xia", "qiu", "dong_flower", "mei", "lan", "zhu", "ju"],
]

private func usageAndExit() -> Never {
    let executable = URL(fileURLWithPath: CommandLine.arguments[0]).lastPathComponent
    fputs("Usage: \(executable) <input.png> <output-directory>\n", stderr)
    exit(64)
}

private func loadPNG(at url: URL) -> CGImage {
    guard let source = CGImageSourceCreateWithURL(url as CFURL, nil),
          let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else {
        fputs("Failed to read PNG: \(url.path)\n", stderr)
        exit(66)
    }
    return image
}

private func writePNG(_ image: CGImage, to url: URL) {
    guard let destination = CGImageDestinationCreateWithURL(
        url as CFURL,
        "public.png" as CFString,
        1,
        nil
    ) else {
        fputs("Failed to create output PNG: \(url.path)\n", stderr)
        exit(73)
    }

    CGImageDestinationAddImage(destination, image, nil)
    guard CGImageDestinationFinalize(destination) else {
        fputs("Failed to write output PNG: \(url.path)\n", stderr)
        exit(74)
    }
}

guard CommandLine.arguments.count == 3 else {
    usageAndExit()
}

let inputURL = URL(fileURLWithPath: CommandLine.arguments[1]).standardizedFileURL
let outputDirectory = URL(fileURLWithPath: CommandLine.arguments[2]).standardizedFileURL
let sourceImage = loadPNG(at: inputURL)

guard sourceImage.width == Int(expectedSourceSize.width),
      sourceImage.height == Int(expectedSourceSize.height) else {
    fputs(
        "Unexpected source size \(sourceImage.width)x\(sourceImage.height); " +
        "expected \(Int(expectedSourceSize.width))x\(Int(expectedSourceSize.height)).\n",
        stderr
    )
    exit(65)
}

guard xBoundsByRow.count == yBounds.count,
      xBoundsByRow.count == tileNamesByRow.count,
      zip(xBoundsByRow, tileNamesByRow).allSatisfy({ $0.count == $1.count }) else {
    fputs("Internal crop configuration is inconsistent.\n", stderr)
    exit(70)
}

do {
    try FileManager.default.createDirectory(
        at: outputDirectory,
        withIntermediateDirectories: true
    )
} catch {
    fputs("Failed to create output directory: \(error)\n", stderr)
    exit(73)
}

var exportedTileCount = 0
for row in xBoundsByRow.indices {
    let yRange = yBounds[row]
    for column in 0..<xBoundsByRow[row].count {
        let xRange = xBoundsByRow[row][column]
        let sourceRect = PixelRect(
            x: xRange.lowerBound,
            y: yRange.lowerBound,
            width: xRange.count,
            height: yRange.count
        )

        guard let croppedTile = sourceImage.cropping(to: sourceRect.cgRect) else {
            fputs("Failed to crop tile at row \(row + 1), column \(column + 1).\n", stderr)
            exit(70)
        }

        let tileName = tileNamesByRow[row][column]
        let tileURL = outputDirectory.appendingPathComponent("\(tileName).png")
        writePNG(croppedTile, to: tileURL)
        exportedTileCount += 1
        print("\(tileName).png: \(croppedTile.width)x\(croppedTile.height)")
    }
}

print("Exported \(exportedTileCount) tightly cropped tile resources.")
print("Output directory: \(outputDirectory.path)")
