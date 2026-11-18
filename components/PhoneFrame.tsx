import Image from "next/image";

export function PhoneFrame({
  src,
  alt,
  className = "",
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-[38px] border-[7px] border-[#1d1d1f] bg-[#1d1d1f] ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={720}
        height={1600}
        className="block h-auto w-full rounded-[31px]"
      />
    </div>
  );
}
