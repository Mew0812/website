import { StudioIcon } from '../components/Studio'

export function About() {
  return <article className="detail profile" data-theme="about">
    <header className="page-banner">
      <StudioIcon id="about" />
      <div className="profile-lead"><h1>プロフィール</h1><div id="profile-basic" /></div>
    </header>
    <div id="profile-groups" />
  </article>
}
