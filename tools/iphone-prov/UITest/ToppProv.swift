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
            if hitta(safari, ["Add to Home Screen"], 1) == nil {
                guard let d = hitta(safari, ["ShareButton", "Share", "Share…"], 4) else { return false }
                d.tap()
            }
        }
        sleep(3); bild(kort + "-2-dela"); trad(kort + "-2-dela", safari)
        if hitta(safari, ["Add to Home Screen"], 1) == nil, let v = hitta(safari, ["View More", "More"], 4) { v.tap(); sleep(2); bild(kort + "-2b-mer"); trad(kort + "-2b-mer", safari) }
        var lagg = hitta(safari, ["Add to Home Screen"], 3)
        for _ in 0..<4 where lagg == nil { safari.swipeUp(); lagg = hitta(safari, ["Add to Home Screen"], 2) }
        guard let l = lagg else { bild(kort + "-fel-lagg"); trad(kort + "-fel-lagg", safari); return false }
        l.tap(); sleep(3); bild(kort + "-3-lagg-till"); trad(kort + "-3-lagg-till", safari)
                bild(kort + "-4-namn")
        // Rutan fylls i efter en stund, och "Add" är grå tills dess.
        let add = safari.buttons["Add"].firstMatch
        for _ in 0..<60 { if add.exists && add.isEnabled && add.isHittable { break }; sleep(1) }
        guard add.exists && add.isEnabled else { bild(kort + "-fel-add"); return false }
        bild(kort + "-5-add"); add.tap(); sleep(4)
        return true
    }

    func oppna(_ ikon: String) -> Bool {
        let i = hem.icons.matching(identifier: ikon).firstMatch
        for forsok in 0..<4 {
            XCUIDevice.shared.press(.home); sleep(2); XCUIDevice.shared.press(.home); sleep(2)
            for _ in 0..<(forsok % 2) { hem.swipeLeft(); sleep(2) }
            for _ in 0..<5 { if i.exists && i.isHittable { i.tap(); sleep(30); return true }; sleep(1) }
        }
        bild(ikon + "-fel-ikon"); trad(ikon + "-fel-ikon", hem); return false
    }
    func punkt(_ x: Double, _ y: Double) -> XCUICoordinate { hem.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y)) }
    func skrolla(_ fran: Double, _ till: Double) { punkt(0.5, fran).press(forDuration: 0.05, thenDragTo: punkt(0.5, till)); sleep(3) }

    /// Lägger till via en lätt sida med samma taggar och öppnar den riktiga sidan som app.
    func sida(_ port: Int, _ start: String, _ namn: String) -> Bool {
        guard laggTill("http://localhost:\(port)/lagg?start=" + start + "&namn=" + namn, namn) else { XCTFail("kunde inte lägga till " + namn); return false }
        guard oppna(namn) else { XCTFail("ikonen saknas: " + namn); return false }
        bild("R-" + namn + "-1-topp"); return true
    }
    /// Överst, skrollad förbi den mörka ytan, och lite tillbaka upp.
    func profil(_ port: Int, _ namn: String) {
        guard sida(port, "/prov-profil", namn) else { return }
        skrolla(0.7, 0.35); bild("R-" + namn + "-2-ner")
        skrolla(0.45, 0.62); bild("R-" + namn + "-3-upp")
    }
    /// Kartan öppnas två gånger, för simulatorn har visat en vit skärm ibland.
    func karta(_ port: Int, _ namn: String) {
        guard sida(port, "/upptack", namn) else { return }
        sleep(40); bild("R-" + namn + "-1b-senare")
        XCUIApplication(bundleIdentifier: "com.apple.webapp").terminate(); sleep(2)
        guard oppna(namn) else { return XCTFail("andra öppningen: " + namn) }
        bild("R-" + namn + "-2-igen")
    }
    func testProfilFore() { profil(4001, "ProfilFore") }
    func testProfilEfter() { profil(4002, "ProfilEfter") }
    func testProfilGammal() { profil(4003, "ProfilGammal") }
    func testProfilMork() { profil(4004, "ProfilMork") }
    func testKartaFore() { karta(4001, "KartaFore") }
    func testKartaEfter() { karta(4002, "KartaEfter") }
    func testKartaGammal() { karta(4003, "KartaGammal") }
    func testKartaMork() { karta(4004, "KartaMork") }
    func vanlig(_ start: String, _ namn: String) {
        guard sida(4002, start, namn) else { return }
        skrolla(0.7, 0.3); bild("R-" + namn + "-2-ner"); skrolla(0.4, 0.6); bild("R-" + namn + "-3-upp")
    }
    /// Före och efter läggs till på samma telefon och öppnas varannan gång, tre gånger var.
    func par(_ start: String, _ a: (Int, String), _ b: (Int, String), _ varv: Int = 3, _ ner: Bool = false) {
        continueAfterFailure = true
        var klara: [String] = []
        for (port, namn) in [a, b] { if laggTill("http://localhost:\(port)/lagg?start=" + start + "&namn=" + namn, namn) { klara.append(namn) } else { XCTFail("kunde inte lägga till " + namn) } }
        for n in 1...varv { for namn in (n % 2 == 1 ? klara : Array(klara.reversed())) {
            let app = XCUIApplication(bundleIdentifier: "com.apple.webapp")
            if app.state != .notRunning { app.terminate(); sleep(3) }
            guard oppna(namn) else { XCTFail("ikonen saknas: " + namn); continue }
            sleep(5); let jobb = String(self.name.filter { $0.isLetter }.suffix(5)); bild("R-\(jobb)-\(namn)-oppning\(n)"); if ner { skrolla(0.7, 0.3); bild("R-\(jobb)-\(namn)-oppning\(n)-ner") }
        } }
    }
    func testNyATopp() { par("/prov-topp", (4002, "TOPP"), (4001, "TOPPGAMMAL"), 2, true) }
    func testNyBKarta() { par("/upptack", (4002, "KARTA"), (4004, "KARTAMORK"), 3) }
    func testNyCPlan() { par("/planera", (4002, "PLAN"), (4003, "PLANGAMMAL"), 3) }
    func testNyDFarj() { par("/farjor", (4002, "FARJ"), (4004, "FARJMORK"), 3, true) }
    func testNyEGaml() { par("/upptack", (4003, "KARTAGAMMAL"), (4004, "PLANMORK"), 2) }
    func testLuftAPlan() { par("/planera", (4005, "PLAN20"), (4006, "PLAN32"), 2) }
    func testLuftBProf() { par("/prov-profil", (4005, "PROF20"), (4006, "PROF32"), 2) }
    func testLuftCFarj() { par("/farjor", (4006, "FARJ32"), (4007, "FARJMORK"), 2, true) }
    func testLuftDMork() { par("/prov-profil", (4007, "PROFMORK"), (4001, "PROFIDAG"), 2) }
    func testLuftEKart() { par("/upptack", (4006, "KART"), (4007, "KARTMORK"), 2) }
    func testSlutAPlan() { par("/planera", (4006, "PLAN"), (4001, "PLANDAG"), 2) }
    func testSlutBProf() { profil(4006, "PROFNY") }
    func testSlutCFarj() { par("/farjor", (4006, "FARJ"), (4007, "FARJMORK"), 2, true) }
    func testSlutDForu() { par("/forum", (4006, "FORUM"), (4001, "FORUMDAG"), 2, true) }
    func testSlutEKart() { par("/upptack", (4007, "KARTMORK"), (4006, "KART"), 2) }
    func testVitA() { par("/prov-profil", (4001, "DAG"), (4006, "NY"), 4) }
    func testVitB() { par("/prov-profil", (4006, "NY"), (4001, "DAG"), 4) }
    func testVitC() { par("/prov-profil", (4001, "DAG"), (4006, "NY"), 4) }
    func testVitD() { par("/farjor", (4006, "NY"), (4001, "DAG"), 3, true) }
    func testVitE() { par("/farjor", (4001, "DAG"), (4006, "NY"), 3, true) }
    func testLiveA() { par("/planera", (4001, "LIVEPLAN"), (4001, "LIVEKART"), 2) }
    func testLiveB() { par("/forum", (4001, "LIVEFORUM"), (4001, "LIVEFORUMB"), 2) }
    func testLiveC() { par("/farjor", (4001, "LIVEFARJ"), (4001, "LIVEFARJB"), 2) }
    func testLiveD() { par("/upptack", (4001, "LIVEUPP"), (4001, "LIVEUPPB"), 2) }
    func testLiveE() { par("/planera", (4001, "LIVEPLANC"), (4001, "LIVEPLAND"), 2) }
    func testLiveF() { par("/forum", (4001, "LIVEFORUMC"), (4001, "LIVEFORUMD"), 2) }
    func testMedA() { par("/planera", (4001, "MED"), (4008, "UTAN"), 3) }
    func testMedB() { par("/planera", (4008, "UTAN"), (4001, "MED"), 3) }
    func testMedC() { par("/planera", (4001, "MED"), (4008, "UTAN"), 3) }
    func testMedD() { par("/planera", (4008, "UTAN"), (4001, "MED"), 3) }
    /// Överst, skrollad ner, lite upp igen (raden kommer tillbaka) och tillbaka till toppen. Två öppningar var.
    func rulla(_ start: String, _ alla: [(Int, String)]) {
        continueAfterFailure = true
        var klara: [String] = []
        for (port, namn) in alla { if laggTill("http://localhost:\(port)/lagg?start=" + start + "&namn=" + namn, namn) { klara.append(namn) } else { XCTFail("kunde inte lägga till " + namn) } }
        for n in 1...2 { for namn in (n == 1 ? klara : Array(klara.reversed())) {
            let app = XCUIApplication(bundleIdentifier: "com.apple.webapp")
            if app.state != .notRunning { app.terminate(); sleep(3) }
            guard oppna(namn) else { XCTFail("ikonen saknas: " + namn); continue }
            sleep(5); let b = "R-\(namn)-oppning\(n)"; bild(b)
            skrolla(0.6, 0.42); bild(b + "-lite")
            skrolla(0.75, 0.25); skrolla(0.75, 0.45); bild(b + "-ner")
            skrolla(0.45, 0.56); bild(b + "-upp")
            skrolla(0.3, 0.85); skrolla(0.3, 0.85); bild(b + "-topp")
        } }
    }
    func testRullaA() { rulla("/forum", [(4009, "NY"), (4001, "DAG")]) }
    func testRullaB() { rulla("/forum", [(4001, "DAGB"), (4009, "NYB")]) }
    func testRullaC() { rulla("/forum", [(4010, "MORK"), (4009, "NYC")]) }
    func testRullaD() { rulla("/topplista", [(4009, "TOPPLISTA"), (4010, "TOPPMORK")]) }
    /// Gammal och ny karta i Safari, med tre stoppade rutor. Bilder tidigt och efter det andra försöket.
    func ruta(_ namn: String) {
        for n in 1...3 {
            XCUIDevice.shared.system.open(URL(string: "http://localhost:4020/karta?n=\(namn)\(n)")!)
            _ = safari.wait(for: .runningForeground, timeout: 30)
            if let k = hitta(safari, ["Continue", "Not Now", "Skip", "Maybe Later"], 1) { k.tap() }
            _ = safari.webViews.firstMatch.staticTexts["Ny"].waitForExistence(timeout: 60)
            sleep(1); bild("R-\(namn)-\(n)-tidigt"); sleep(12); bild("R-\(namn)-\(n)-sen")
        }
    }
    func testRutaA() { ruta("RUTAA") }
    func testRutaB() { ruta("RUTAB") }
    func testBandA() { rulla("/forum/hamnar-bryggor/2802e502-02c4-4586-a54a-765923c7675b", [(4009, "TRAD"), (4010, "TRADMORK")]) }
    func testBandB() { rulla("/forum/hamnar-bryggor/2802e502-02c4-4586-a54a-765923c7675b", [(4010, "TRADMORK"), (4009, "TRAD")]) }
    func testBandC() { rulla("/forum/o/sandhamn", [(4009, "OFORUM"), (4010, "OFORUMMORK")]) }
    func testBandD() { rulla("/forum/o/sandhamn", [(4001, "OFORUMDAG"), (4009, "OFORUM")]) }
    func testKlockaA() { rulla("/", [(4013, "KSTARTMORK"), (4012, "KSTART")]) }
    func testKlockaB() { rulla("/forum", [(4012, "KFORUM"), (4013, "KFORUMMORK")]) }
    func testKlockaC() { rulla("/o/moja", [(4012, "KMOJA")]); rulla("/rutter", [(4012, "KRUTT")]) }
    func testKlockaD() { rulla("/planera", [(4012, "KPLAN")]); rulla("/upptack/huvudskar-gasthamn", [(4012, "KPLATS")]) }
    func testStorA() { par("/planera", (4001, "FORE"), (4002, "EFTER"), 5) }
    func testStorB() { par("/planera", (4002, "EFTER"), (4001, "FORE"), 5) }
    func testStorC() { par("/upptack", (4001, "FORE"), (4002, "EFTER"), 5) }
    func testStorD() { par("/upptack", (4002, "EFTER"), (4001, "FORE"), 5) }
    func testStorE() { par("/upptack", (4001, "FORE"), (4002, "EFTER"), 5) }
    func testParPlanera() { par("/planera", (4001, "PlanFore"), (4002, "PlanEfter")) }
    func testParKarta() { par("/upptack", (4001, "KartFore"), (4002, "KartEfter")) }
    func testParMork() { par("/upptack", (4004, "KartMork"), (4002, "KartLjus")) }
    /// Samma sida öppnas fyra gånger, för att räkna vita skärmar med och utan ändringen.
    func fyra(_ port: Int, _ start: String, _ namn: String) {
        guard sida(port, start, namn) else { return }
        sleep(20); bild("R-" + namn + "-oppning1")
        for n in 2...4 {
            XCUIApplication(bundleIdentifier: "com.apple.webapp").terminate(); sleep(2)
            guard oppna(namn) else { return XCTFail("öppning \(n): " + namn) }
            sleep(20); bild("R-" + namn + "-oppning\(n)")
        }
    }
    func testFyraPlaneraFore() { fyra(4001, "/planera", "PlanFore") }
    func testFyraPlaneraEfter() { fyra(4002, "/planera", "PlanEfter") }
    func testFyraKartaFore() { fyra(4001, "/upptack", "KartFore") }
    func testFyraKartaEfter() { fyra(4002, "/upptack", "KartEfter") }
    func testFyraKartaMork() { fyra(4004, "/upptack", "KartMork") }
    func testPlanera() { vanlig("/planera", "Planera") }
    func testFlode() { vanlig("/feed", "Flode") }
    /// En runda genom de vanliga sidorna, via menyn längst ner.
    func testTur() {
        guard sida(4002, "/", "Tur") else { return }
        skrolla(0.7, 0.3); bild("R-Tur-2-start-ner")
        punkt(0.32, 0.935).tap(); sleep(10); bild("R-Tur-3-planera")
        skrolla(0.7, 0.3); bild("R-Tur-4-planera-ner")
        punkt(0.68, 0.935).tap(); sleep(10); bild("R-Tur-5-flode")
        skrolla(0.7, 0.3); bild("R-Tur-6-flode-ner")
    }
}
