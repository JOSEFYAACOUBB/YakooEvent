/** @jsxImportSource ./i18n */
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../../supabaseClient";
import logo from "../../photos/logo-crop.png";
import { CREAM, FAR, MID, NAVY, pines, ridge } from "../site/scenery";
import { FlagPole } from "../site/tunisia";
import { useLang } from "./shared";

const ART = { far: ridge(11, 40, 190, 5, 600), mid: ridge(29, 170, 190, 4, 600), trees: pines(7, 540, 60, 130, 30, 600) };

export default function LoginPage({ onLogin }: { onLogin: () => void }) {
  const { lang, setLang, tr } = useLang();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) { setError("Saisissez votre email et votre mot de passe."); return; }
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) {
      setError(authError.message === "Invalid login credentials" ? "Email ou mot de passe incorrect."
        : authError.message === "Email not confirmed" ? "Cet email n'est pas encore confirmé dans Supabase."
          : "Connexion impossible : " + authError.message);
      setLoading(false);
      return;
    }
    // La base décide qui est administrateur (admin_users)
    const { data: allowed, error: adminError } = await supabase.rpc("is_admin");
    if (adminError || !allowed) {
      await supabase.auth.signOut({ scope: "local" });
      setError("Ce compte n'a pas accès à l'administration. Il faut le rôle Admin ou Super Admin et le statut Actif.");
      setLoading(false);
      return;
    }
    onLogin();
  };

  return (
    <div className="login">
      <div className="login-art" aria-hidden="true">
        <p>Yakoo<br />Events</p>
        <svg viewBox="0 0 1440 600" preserveAspectRatio="xMidYMax slice">
          <circle cx="900" cy="190" r="150" fill={CREAM} />
          <path d={ART.far} fill={FAR} />
          <path d={ART.mid} fill={MID} />
          <path d={ART.trees} fill={NAVY} />
          <g transform="translate(640 545)"><FlagPole height={190} scale={0.95} pole={CREAM} /></g>
          <path d="M-20 150 L1460 420" stroke={NAVY} strokeWidth="5" />
        </svg>
      </div>
      <form className="login-form" onSubmit={handleSubmit} noValidate>
        <img src={logo} alt="Yakoo Events" />
        <div>
          <h1>{tr("Connexion")}</h1>
          <p className="muted">{tr("Accédez à votre espace administrateur")}</p>
        </div>
        <label className="a-field">Email
          <input type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} dir="ltr" />
        </label>
        <label className="a-field">{tr("Mot de passe")}
          <span className="pass" dir="ltr">
            <input type={showPass ? "text" : "password"} autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShowPass(!showPass)} aria-label={showPass ? "Masquer le mot de passe" : "Afficher le mot de passe"}>{showPass ? <EyeOff size={18} /> : <Eye size={18} />}</button>
          </span>
        </label>
        {error && <p role="alert" className="late">{error}</p>}
        <button type="submit" disabled={loading} className="a-btn a-btn-amber">{loading ? "Connexion..." : tr("Se connecter")}</button>
        <button type="button" className="muted underline self-start" translate="no" onClick={() => setLang(lang === "fr" ? "ar" : "fr")}>{lang === "fr" ? "العربية" : "Français"}</button>
      </form>
    </div>
  );
}
