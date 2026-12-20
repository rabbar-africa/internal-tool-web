"use client";

import { createIcon } from "@chakra-ui/react";

export const CameraIcon = createIcon({
  displayName: "CameraIcon",
  viewBox: "0 0 24 24",
  path: (
    <>
      <path
        d="M4 7.5h3l1.5-2.25h7L17 7.5h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V9A1.5 1.5 0 0 1 4 7.5Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="13"
        r="3.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </>
  ),
});
