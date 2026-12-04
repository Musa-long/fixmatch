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
      </nav>

      <a className="btn small" href="/#predictions">
        Unlock picks ↗
      </a>
    </header>
  );
}
