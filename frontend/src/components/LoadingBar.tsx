export default function LoadingBar({ active }: { active: boolean }) {
  return <div className={`loading-bar${active ? " active" : ""}`} aria-hidden />;
}
