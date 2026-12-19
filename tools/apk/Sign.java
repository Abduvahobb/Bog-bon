import com.android.apksig.*;
import java.io.*;
import java.security.*;
import java.security.cert.X509Certificate;
import java.util.*;

public class Sign {
    public static void main(String[] a) throws Exception {
        KeyStore ks = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[0])) { ks.load(in, a[1].toCharArray()); }
        PrivateKey k = (PrivateKey) ks.getKey("dokon", a[1].toCharArray());
        X509Certificate c = (X509Certificate) ks.getCertificate("dokon");
        ApkSigner.SignerConfig sc = new ApkSigner.SignerConfig.Builder("DOKON", k, Collections.singletonList(c)).build();
        new ApkSigner.Builder(Collections.singletonList(sc))
            .setInputApk(new File(a[2])).setOutputApk(new File(a[3]))
            .setMinSdkVersion(24).setV1SigningEnabled(false).setV2SigningEnabled(true)
            .build().sign();
        ApkVerifier.Result r = new ApkVerifier.Builder(new File(a[3])).build().verify();
        System.out.println("verified=" + r.isVerified() + " v1=" + r.isVerifiedUsingV1Scheme() + " v2=" + r.isVerifiedUsingV2Scheme());
        for (ApkVerifier.IssueWithParams e : r.getErrors()) System.out.println("ERR " + e);
        for (ApkVerifier.IssueWithParams w : r.getWarnings()) System.out.println("WARN " + w);
    }
}
