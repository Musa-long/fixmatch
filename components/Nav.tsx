export default function Nav() {
  return (
    <header className="wrap nav">
      <a className="logo" href="/">
        GOAL<span>LOCK</span>
        <small>FOOTBALL INTELLIGENCE</small>
      </a>

      <nav className="navlinks">
        <a href="/#predictions">Predictions</a>
        <a href="/#how">How it works</a>
        <a href="/#about">About</a>
        <a href="/login">Login</a>
        <a href="/register">Register</a>
      </nav>

      <a className="btn small" href="/register">
        Create Account ↗
      </a>
    </header>
  );
}
