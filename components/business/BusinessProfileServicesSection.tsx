type BusinessProfileServicesSectionProps = {
  services: string[];
};

export default function BusinessProfileServicesSection({
  services,
}: BusinessProfileServicesSectionProps) {
  if (!services.length) {
    return <p className="mt-3 text-sm text-stone-400">No services listed.</p>;
  }

  const visible = services.slice(0, 10);

  return (
    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
      {visible.map((service, index) => (
        <li
          key={`${service}-${index}`}
          className="rounded-xl border border-stone-200 bg-white px-3.5 py-3 text-sm font-medium leading-5 text-[#153551]"
        >
          {service}
        </li>
      ))}
    </ul>
  );
}
