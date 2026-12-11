export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#e2ddd2] bg-[#faf8f4] px-6 py-14 text-center dark:border-[#312e29] dark:bg-[#1a1816]">
      {Icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#f2e8df] text-[#a65e3b] dark:bg-[#2d231c] dark:text-[#c8764f]">
          <Icon size={24} strokeWidth={1.6} />
        </div>
      )}
      <h3 className="font-serif text-xl font-medium text-[#26241f] dark:text-[#efeae2]">
        {title}
      </h3>
      {description && (
        <p className="mt-2 max-w-md text-sm leading-relaxed text-[#68645c] dark:text-[#b5afa4]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
