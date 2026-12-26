import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getAuthorInitials } from "../../utils/blogUtils";

interface BlogAuthorAvatarProps {
  name?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<BlogAuthorAvatarProps["size"]>, string> = {
  sm: "size-6 text-[10px]",
  md: "size-8 text-[11px]",
  lg: "size-10 text-xs",
};

export function BlogAuthorAvatar({
  name,
  size = "md",
  className,
}: BlogAuthorAvatarProps) {
  return (
    <Avatar className={cn(SIZE_CLASSES[size], "shrink-0", className)}>
      <AvatarFallback className="bg-[#ECF4E3] font-semibold text-[#3B6806] dark:bg-primary/15 dark:text-primary">
        {getAuthorInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
