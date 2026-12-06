import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

public final class TextEngine {
    public static void main(String[] args) throws Exception {
        byte[] data = System.in.readNBytes(8193);
        if (data.length > 8192) System.exit(2);
        String digest = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        System.out.println(digest + " " + data.length);
    }
}
