package app.minuvo;

import android.os.Build;
import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(Edges.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Al quitar la portada, Android baja la app unos puntos y la vuelve a subir; en la primera apertura a veces no la sube
        // y queda una franja negra arriba. Si la portada la quita la app, ese movimiento no ocurre.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            getSplashScreen().setOnExitAnimationListener(portada -> portada.animate().alpha(0).setDuration(200).withEndAction(portada::remove));
        }
    }
}
