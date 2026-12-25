import XCTest

/// Lägger till sidor på hemskärmen via Safari och tar skärmbilder av dem som appar.
/// Simulatorn skriver direkt till värddatorns /tmp/prov.
@MainActor
final class ToppProv: XCTestCase {
    let ut = URL(fileURLWithPath: "/tmp/prov")
    let safari = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    let hem = XCUIApplication(bundleIdentifier: "com.apple.springboard")

    func bild(_ namn: String) {
        try? XCUIScreen.main.screenshot().pngRepresentation.write(to: ut.appendingPathComponent(namn + ".png"))
    }
    func trad(_ namn: String, _ app: XCUIApplication) {
        try? app.debugDescription.write(to: ut.appendingPathComponent(namn + ".txt"), atomically: true, encoding: .utf8)
    }
    /// Första träffen på någon av etiketterna, oavsett elementtyp.
    func hitta(_ app: XCUIApplication, _ etiketter: [String], _ s: TimeInterval = 4) -> XCUIElement? {
        let p = NSPredicate(format: "label IN %@ OR identifier IN %@", etiketter, etiketter)
        let slut = Date().addingTimeInterval(s)
        repeat {
            for q in [app.buttons, app.cells, app.staticTexts, app.otherElements] {
                let e = q.matching(p).firstMatch
                if e.exists && e.isHittable { return e }
            }
            usleep(300_000)
        } while Date() < slut
        return nil
    }

    func laggTill(_ adress: String, _ kort: String) -> Bool {
        safari.terminate(); sleep(1)
        XCUIDevice.shared.system.open(URL(string: adress)!)
        _ = safari.wait(for: .runningForeground, timeout: 20)
        for _ in 0..<3 { if let k = hitta(safari, ["Continue", "Not Now", "Skip", "Maybe Later", "Close"], 2) { k.tap() } }
        // Simulatorn är långsam: vänta tills sidan har innehåll, högst 90 sekunder.
        let slut = Date().addingTimeInterval(90)
        while Date() < slut && safari.webViews.firstMatch.descendants(matching: .staticText).count < 3 { sleep(2) }
        sleep(4)
        bild(kort + "-0-safari"); trad(kort + "-0-safari", safari)
        if let d = hitta(safari, ["ShareButton", "Share"], 2) { d.tap() } else {
            guard let m = hitta(safari, ["MoreMenuButton", "PageFormatMenuButton", "More", "Page Menu", "More Options"], 4) else { trad(kort + "-fel-meny", safari); return false }
            m.tap(); sleep(1); bild(kort + "-1-meny"); trad(kort + "-1-meny", safari)
            guard let d = hitta(safari, ["ShareButton", "Share"], 4) else { return false }
            d.tap()
        }
        sleep(3); bild(kort + "-2-dela"); trad(kort + "-2-dela", safari)
        if let v = hitta(safari, ["View More"], 4) { v.tap(); sleep(2); bild(kort + "-2b-mer"); trad(kort + "-2b-mer", safari) }
        var lagg = hitta(safari, ["Add to Home Screen"], 3)
        for _ in 0..<4 where lagg == nil { safari.swipeUp(); lagg = hitta(safari, ["Add to Home Screen"], 2) }
        guard let l = lagg else { bild(kort + "-fel-lagg"); trad(kort + "-fel-lagg", safari); return false }
        l.tap(); sleep(3); bild(kort + "-3-lagg-till"); trad(kort + "-3-lagg-till", safari)
        guard let a = hitta(safari, ["Add"], 5) else { return false }
        a.tap(); sleep(3)
        return true
    }

    func oppna(_ ikon: String, _ kort: String) -> Bool {
        XCUIDevice.shared.press(.home); sleep(2)
        let i = hem.icons[ikon]
        for _ in 0..<3 where !(i.exists && i.isHittable) { hem.swipeLeft(); sleep(1) }
        guard i.exists else { bild(kort + "-fel-ikon"); trad(kort + "-fel-ikon", hem); return false }
        i.tap(); sleep(40)
        return true
    }
    func tryck(_ x: Double, _ y: Double) { hem.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)).tap() }

    /// Jämförelsen: dagens app, med black-translucent. Här ska suddet synas.
    func testA_dagensApp() {
        XCTAssertTrue(laggTill("https://svalla.se/", "a"), "kunde inte lägga till Svalla")
        XCTAssertTrue(oppna("Svalla", "a"), "ikonen Svalla saknas")
        bild("A1-dagens-app-topp")
        hem.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.75)).press(forDuration: 0.05, thenDragTo: hem.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.45)))
        sleep(2); bild("A2-dagens-app-skrollad")
    }

    /// Provet: default plus osynlig färgremsa, tre lägen.
    func testB_provsidan() {
        XCTAssertTrue(laggTill("https://svalla.se/designforslag/toppen", "b"), "kunde inte lägga till Prov toppen")
        XCTAssertTrue(oppna("Prov toppen", "b"), "ikonen Prov toppen saknas")
        bild("B1-profil")
        tryck(0.5, 0.493); sleep(25); bild("B2-karta")
        tryck(0.8, 0.493); sleep(6); bild("B3-lista")
    }
}
