type Point = [number, number];

function Sprig({ start, bend, tip, count, scale }: {
  start: Point; bend: Point; tip: Point; count: number; scale: number;
}) {
  return (
    <g>
      <path d={`M${start} Q${bend} ${tip}`} fill="none" stroke="currentColor" strokeWidth="1.5" />
      {Array.from({ length: count }, (_, index) => {
        const t = (index + 1) / (count + 1);
        const u = 1 - t;
        const x = u * u * start[0] + 2 * u * t * bend[0] + t * t * tip[0];
        const y = u * u * start[1] + 2 * u * t * bend[1] + t * t * tip[1];
        const dx = u * (bend[0] - start[0]) + t * (tip[0] - bend[0]);
        const dy = u * (bend[1] - start[1]) + t * (tip[1] - bend[1]);
        const angle = Math.atan2(dx, -dy) * 180 / Math.PI + (index % 2 ? 48 : -48);
        return (
          <path key={index} d="M0 0Q-9-12 0-25Q10-12 0 0Z"
            transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale * (1 - t * 0.35)})`} />
        );
      })}
    </g>
  );
}

function WindowView({ night }: { night: boolean }) {
  const id = night ? 'room-night' : 'room-day';
  return (
    <svg className="studio-window" viewBox="0 0 100 800" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x2="0" y2="1">
          <stop stopColor={night ? '#182847' : '#e8eedb'} />
          <stop offset="1" stopColor={night ? '#52658a' : '#bdcb9a'} />
        </linearGradient>
        <linearGradient id={`${id}-frame`}>
          <stop stopColor={night ? '#67718a' : '#fcf9e6'} />
          <stop offset=".55" stopColor={night ? '#a1a9b7' : '#e8e5d1'} />
          <stop offset="1" stopColor={night ? '#424d65' : '#a4a48c'} />
        </linearGradient>
      </defs>
      <path fill={`url(#${id}-sky)`} d="M0 0h100v800H0z" />
      <g fill={night ? '#263d54' : '#718b52'} color={night ? '#263d54' : '#718b52'} opacity=".78">
        <Sprig start={[-8, 193]} bend={[43, 140]} tip={[29, 68]} count={8} scale={1.15} />
        <Sprig start={[76, 432]} bend={[18, 381]} tip={[46, 302]} count={6} scale={1.3} />
        <Sprig start={[-4, 684]} bend={[55, 638]} tip={[58, 546]} count={9} scale={1.05} />
        <Sprig start={[4, 790]} bend={[41, 762]} tip={[35, 716]} count={4} scale={0.9} />
      </g>
      <g fill={night ? '#adb9d0' : '#fffde9'} opacity=".28">
        <path d="M5 0h8l56 800H57zM38 0h3l56 800h-4z" />
      </g>
      <g fill={`url(#${id}-frame)`}>
        <path d="M0 0h9v800H0zM74 0h21v800H74z" />
        <path d="M0 203l78 17v15L0 218zM0 448l78 17v16L0 464zM0 692l78 17v17L0 709z" />
      </g>
      <path fill={night ? '#303c53' : '#8b9078'} d="M95 0h5v800h-5z" />
      <path fill={night ? '#bac2d2' : '#fffbea'} d="M75 0h3v800h-3z" />
      <g fill={night ? '#424d65' : '#a2a38c'}>
        <path d="M70 0h4v800h-4zM0 218l70 15v3L0 221zM0 464l70 15v3L0 467zM0 709l70 15v3L0 712z" />
      </g>
      <g fill={night ? '#aab4c9' : '#fffbea'}>
        <path d="M66 0h3v800h-3zM0 203l70 15v3L0 206zM0 448l70 15v3L0 451zM0 692l70 15v3L0 695z" />
      </g>
    </svg>
  );
}

export function StudioRoom() {
  return (
    <div className="studio-room" aria-hidden="true">
      <div className="studio-room__day">
        <div className="studio-room__sun" />
        <div className="studio-room__shadows" />
        <WindowView night={false} />
      </div>
      <div className="studio-room__night">
        <div className="studio-room__glow" />
        <WindowView night />
      </div>
    </div>
  );
}
