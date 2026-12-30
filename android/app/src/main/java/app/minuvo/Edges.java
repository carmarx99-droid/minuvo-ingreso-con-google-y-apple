package app.minuvo;

import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.view.View;
import android.view.Window;
import androidx.core.view.ViewCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Pinta detrás de la hora y de la barra de gestos con los colores de la pantalla. Hace falta en los Android cuyo WebView
 * todavía no dibuja hasta los bordes: ahí se vería siempre el cielo claro de la portada, y la hora no se leería de noche.
 */
@CapacitorPlugin(name = "Edges")
public class Edges extends Plugin {

    @PluginMethod
    public void paint(PluginCall call) {
        int top;
        int bottom;
        try {
            top = Color.parseColor(call.getString("top", ""));
            bottom = Color.parseColor(call.getString("bottom", ""));
        } catch (IllegalArgumentException | StringIndexOutOfBoundsException e) {
            call.reject("color");
            return;
        }
        getActivity()
            .runOnUiThread(() -> {
                Window window = getActivity().getWindow();
                View decor = window.getDecorView();
                // La mitad de arriba de un color y la de abajo del otro; el centro lo tapa la app.
                window.setBackgroundDrawable(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, new int[] { top, top, bottom, bottom }));
                // Cambiar el fondo le quita a la ventana sus márgenes: se piden otra vez.
                ViewCompat.requestApplyInsets(decor);
                call.resolve();
            });
    }
}
