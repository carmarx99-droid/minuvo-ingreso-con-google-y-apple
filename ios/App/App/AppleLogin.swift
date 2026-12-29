import AuthenticationServices
import Capacitor

/// La hoja de «Continuar con Apple». La app la llama desde `src/native/phone.ts`.
/// Entrega dos cosas de un solo uso: `token`, con el que Supabase reconoce a la persona, y `code`, con el que el servidor corta el permiso al borrar la cuenta.
@objc(AppleLogin)
class AppleLogin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "AppleLogin"
    let jsName = "AppleLogin"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authorize", returnType: CAPPluginReturnPromise)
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
