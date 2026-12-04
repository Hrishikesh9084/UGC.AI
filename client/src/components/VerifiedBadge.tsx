import { BadgeCheck } from "lucide-react";

type VerifiedBadgeProps = {
    isVerified?: boolean;
    className?: string;
};

const VerifiedBadge = ({ isVerified, className = "size-4" }: VerifiedBadgeProps) => (
    isVerified ? (
        <span role="img" aria-label="Verified account" title="Verified account" className={`inline-flex shrink-0 ${className}`}>
            <BadgeCheck aria-hidden="true" className="size-full text-sky-400" />
        </span>
    ) : null
);

export default VerifiedBadge;
