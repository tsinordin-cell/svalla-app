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
        // Simulatorn är långsam och tappar ibland adressen: försök tre gånger, vänta 60 s på innehåll.
        var laddad = false
        for _ in 0..<3 where !laddad {
            XCUIDevice.shared.system.open(URL(string: adress)!)
            _ = safari.wait(for: .runningForeground, timeout: 30)
            if let k = hitta(safari, ["Continue", "Not Now", "Skip", "Maybe Later"], 1) { k.tap() }
            let slut = Date().addingTimeInterval(60)
            while Date() < slut {
                if safari.webViews.firstMatch.exists && safari.webViews.firstMatch.descendants(matching: .staticText).count >= 3 { laddad = true; break }
                sleep(2)
            }
        }
        sleep(4)
        bild(kort + "-0-safari"); trad(kort + "-0-safari", safari)
        guard laddad else { return false }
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
        if let r = hitta(safari, ["Clear text"], 3) { r.tap(); sleep(1); safari.typeText(kort); sleep(1) }
        bild(kort + "-4-namn")
        guard let a = hitta(safari, ["Add"], 5) else { return false }
        a.tap(); sleep(3)
        return true
    }

    func oppna(_ ikon: String) -> Bool {
        XCUIDevice.shared.press(.home); sleep(2); XCUIDevice.shared.press(.home); sleep(2)
        let i = hem.icons.matching(identifier: ikon).firstMatch
        for _ in 0..<3 where !(i.exists && i.isHittable) { hem.swipeLeft(); sleep(1) }
        guard i.exists && i.isHittable else { bild(ikon + "-fel-ikon"); trad(ikon + "-fel-ikon", hem); return false }
        i.tap(); sleep(35)
        return true
    }
    func punkt(_ x: Double, _ y: Double) -> XCUICoordinate { hem.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    func skrolla(_ fran: Double, _ till: Double) { punkt(0.5, fran).press(forDuration: 0.05, thenDragTo: punkt(0.5, till)); sleep(3) }

    /// Lägger till sidan, öppnar den som app och tar bilder: överst, skrollad ner och lite tillbaka upp.
    func sida(_ adress: String, _ namn: String, skroll: Bool = true) {
        guard laggTill(adress, namn) else { return XCTFail("kunde inte lägga till " + namn) }
        guard oppna(namn) else { return XCTFail("ikonen saknas: " + namn) }
        bild("R-" + namn + "-1-topp")
        guard skroll else { return }
        skrolla(0.7, 0.35); skrolla(0.7, 0.35); bild("R-" + namn + "-2-ner")
        skrolla(0.45, 0.62); bild("R-" + namn + "-3-upp")
    }

    func testStartFore() { sida("http://localhost:4001/", "StartFore") }
    func testStartEfter() { sida("http://localhost:4002/", "StartEfter") }
    func testKartaFore() { sida("http://localhost:4001/upptack", "KartaFore", skroll: false) }
    func testKartaEfter() { sida("http://localhost:4002/upptack", "KartaEfter", skroll: false) }
    func testRutterEfter() { sida("http://localhost:4002/rutter", "RutterEfter") }
    func testLagen() {
        sida("http://localhost:4002/designforslag/toppen", "Lagen", skroll: false)
        punkt(0.5, 0.493).tap(); sleep(20); bild("R-Lagen-2-karta")
        punkt(0.8, 0.493).tap(); sleep(5); bild("R-Lagen-3-lista")
    }
}
