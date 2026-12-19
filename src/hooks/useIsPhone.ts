// האם המסך ברוחב של טלפון. לתרשימים שצריכים פריסה אחרת כשאין מקום לכל התוויות.
import { useMediaQuery, type Theme } from "@mui/material";

export const useIsPhone = () => useMediaQuery((theme: Theme) => theme.breakpoints.down("sm"));
