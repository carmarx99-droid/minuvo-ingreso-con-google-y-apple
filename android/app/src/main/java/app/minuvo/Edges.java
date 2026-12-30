package app.minuvo;

import android.graphics.Color;
import android.graphics.drawable.Drawable;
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

    private int[] colors;
    private Drawable painted;

    /**
     * SystemBars, de Capacitor, vuelve a poner el cielo claro cada vez que el teléfono cambia un ajuste (el modo oscuro, el tamaño
     * de la letra) o la app cambia el color de la hora. Se revisa antes de dibujar: si el fondo ya no es el nuestro, se pone otra vez.
     */
    @Override
    public void load() {
        getActivity()
            .getWindow()
            .getDecorView()
            .getViewTreeObserver()
            .addOnPreDrawListener(() -> {
                if (colors != null && getActivity().getWindow().getDecorView().getBackground() != painted) apply();
                return true;
            });
    }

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
                // La mitad de arriba de un color y la de abajo del otro; el centro lo tapa la app.
                colors = new int[] { top, top, bottom, bottom };
                apply();
                call.resolve();
            });
    }

    private void apply() {
        Window window = getActivity().getWindow();
        View decor = window.getDecorView();
        window.setBackgroundDrawable(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM, colors));
        painted = decor.getBackground();
        // Cambiar el fondo le quita a la ventana sus márgenes: se piden otra vez.
        ViewCompat.requestApplyInsets(decor);
    }
}
