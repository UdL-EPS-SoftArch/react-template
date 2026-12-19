/** Re-mounts on every navigation, so each page fades up into view. */
export default function Template({ children }: { children: React.ReactNode }) {
    return <div className="rise">{children}</div>;
}
