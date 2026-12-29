import AuthenticationServices
import Capacitor

/// La hoja de «Continuar con Apple». La app la llama desde `src/native/phone.ts`.
/// Entrega dos cosas de un solo uso: `token`, con el que Supabase reconoce a la persona, y `code`, con el que el servidor corta el permiso al borrar la cuenta.
@objc(AppleLogin)
class AppleLogin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "AppleLogin"
    let jsName = "AppleLogin"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "button", returnType: CAPPluginReturnPromise)
    ]
    private var waiting: CAPPluginCall?

    @objc func authorize(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonce"), !nonce.isEmpty else { return call.reject("Falta nonce") }
        DispatchQueue.main.async {
            guard self.waiting == nil else { return call.reject("canceled") }
            self.waiting = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.email]
            request.nonce = nonce
            let sheet = ASAuthorizationController(authorizationRequests: [request])
            sheet.delegate = self
            sheet.presentationContextProvider = self
            sheet.performRequests()
        }
    }

    /// El botón oficial, dibujado por el sistema con su logo y su texto, como imagen. Así no se copia ni se imita nada de Apple.
    @objc func button(_ call: CAPPluginCall) {
        let size = CGSize(width: call.getDouble("width") ?? 0, height: call.getDouble("height") ?? 0)
        guard size.width >= 140, size.height >= 30, size.width < 2000, size.height < 200 else { return call.reject("Medidas fuera de lo que pide Apple") }
        DispatchQueue.main.async {
            guard let window = self.bridge?.viewController?.view.window else { return call.reject("Sin ventana") }
            let button = ASAuthorizationAppleIDButton(type: .continue, style: call.getBool("dark", false) ? .white : .black)
            button.cornerRadius = CGFloat(call.getDouble("radius") ?? 0)
            button.frame = CGRect(origin: .zero, size: size)
            button.accessibilityElementsHidden = true
            window.insertSubview(button, at: 0) // detrás de la app: solo se dibuja lo que está en una ventana
            button.layoutIfNeeded()
            var drawn = false
            let image = UIGraphicsImageRenderer(size: size).image { _ in drawn = button.drawHierarchy(in: button.bounds, afterScreenUpdates: true) }
            button.removeFromSuperview()
            guard drawn, let png = image.pngData() else { return call.reject("No se pudo dibujar") }
            call.resolve(["image": "data:image/png;base64," + png.base64EncodedString()])
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let person = authorization.credential as? ASAuthorizationAppleIDCredential
        let text = { (data: Data?) in data.flatMap { String(data: $0, encoding: .utf8) } }
        if let token = text(person?.identityToken), let code = text(person?.authorizationCode) {
            waiting?.resolve(["token": token, "code": code])
        } else {
            waiting?.reject("Apple no entregó con qué entrar")
        }
        waiting = nil
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let closed = (error as? ASAuthorizationError)?.code == .canceled
        waiting?.reject(closed ? "canceled" : error.localizedDescription)
        waiting = nil
    }
}
