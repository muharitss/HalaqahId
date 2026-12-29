import { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/features/auth/components/auth-provider";
import { isPlatformSuperadminUser } from "@/routes/guards";
import {
  findActiveNavMatch,
  getNavigationGroups,
  isSubItemActive,
} from "@/config/navigation";
import { Term } from "@/components/ui/Term";
import { FeatureGate } from "@/components/ui/FeatureGate";
import { PermissionGate } from "@/components/ui/PermissionGate";
import { cn } from "@/lib/utils";

export function PageSubNav() {
  const { user } = useAuth();
  const location = useLocation();

  const isPlatformSuperadmin = isPlatformSuperadminUser(user);
  const navGroups = useMemo(
    () => getNavigationGroups(user?.role, { isPlatformSuperadmin }),
    [user?.role, isPlatformSuperadmin]
  );

  const match = useMemo(
    () => findActiveNavMatch(navGroups, location.pathname),
    [navGroups, location.pathname]
  );

  if (!user || !match || !match.showSubNav || !match.item.subItems?.length) {
    return null;
  }

  return (
    <nav
      aria-label={`Sub-navigasi ${match.item.label}`}
      className="border-b border-border/80 -mx-1 px-1 print:hidden"
    >
      <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {match.item.subItems.map((sub) => {
          const IconComp = sub.icon;
          const isActive = isSubItemActive(sub, location.pathname);

          let node = (
            <Link
              key={sub.path}
              to={sub.path}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap px-3 py-2.5 text-sm border-b-2 -mb-px transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 rounded-t-sm",
                isActive
                  ? "border-primary text-foreground font-semibold"
                  : "border-transparent text-muted-foreground font-medium hover:text-foreground hover:border-border"
              )}
            >
              {IconComp && (
                <IconComp
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                />
              )}
              <span>
                {sub.termCode ? (
                  <>
                    {sub.termPrefix || ""}
                    <Term code={sub.termCode} />
                  </>
                ) : (
                  sub.label
                )}
              </span>
            </Link>
          );

          if (sub.featureCode) {
            node = (
              <FeatureGate key={`sub-feature-${sub.path}`} code={sub.featureCode}>
                {node}
              </FeatureGate>
            );
          }

          if (sub.permission) {
            node = (
              <PermissionGate key={`sub-perm-${sub.path}`} permission={sub.permission}>
                {node}
              </PermissionGate>
            );
          }

          return node;
        })}
      </div>
    </nav>
  );
}
