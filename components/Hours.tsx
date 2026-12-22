import { hours } from "@/lib/site";

export function Hours() {
  return (
    <dl className="tm-hours">
      {hours.map((h) => (
        <div key={h.days}><dt>{h.days}</dt><dd>{h.time}</dd></div>
      ))}
    </dl>
  );
}
