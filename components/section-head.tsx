export function SectionHead({ index, label, jp, right }: { index: string; label: string; jp?: string; right?: string }) {
  return (
    <div className="meta flex items-center justify-between px-4 py-3 text-muted md:px-8">
      <span className="flex items-center gap-3">
        <span className="text-accent">{index}</span>
        <span className="text-fg">{label}</span>
        {jp && (
          <span lang="ja" className="normal-case tracking-normal">
            {jp}
          </span>
        )}
      </span>
      {right && <span>{right}</span>}
    </div>
  );
}
