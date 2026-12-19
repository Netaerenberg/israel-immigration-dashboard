// שלד אפור בזמן טעינה, במבנה של העמוד, כדי שהתוכן לא יקפוץ כשהוא מגיע.
import { Skeleton, Stack } from "@mui/material";

/** שלד של התוכן בלבד. */
export function ContentSkeleton() {
  return <Skeleton variant="rounded" height={440} role="status" aria-label="טוען נתונים" />;
}

export default function PageSkeleton() {
  return (
    <Stack spacing={4}>
      <Stack spacing={1}>
        <Skeleton variant="rounded" height={38} width="55%" />
        <Skeleton variant="rounded" height={22} width="80%" />
      </Stack>
      <ContentSkeleton />
    </Stack>
  );
}
