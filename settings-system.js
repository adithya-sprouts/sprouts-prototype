/* Settings candidate. All edits are local prototype interactions. */
(()=>{
  const E=value=>window.esc?window.esc(String(value??'')):String(value??'').replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  // Exact Central Icons exports. Only paint color is tokenized; geometry is unchanged.
  // Variant: filled=off, stroke=2, radius=0, join=round.
  const SETTINGS_CENTRAL_ICONS={
    "moon":{"source":"assets/central-icons/moon.svg","body":"<path d=\"M20.9677 12.7677C19.84 13.5449 18.4732 14 17 14C13.134 14 10 10.866 10 7C10 5.52692 10.455 4.16011 11.2322 3.03247C6.62302 3.42302 3.00391 7.28792 3.00391 11.9981C3.00391 16.9677 7.03251 20.9963 12.002 20.9963C16.7123 20.9963 20.5773 17.377 20.9677 12.7677Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "cloud":{"source":"assets/central-icons/cloud.svg","body":"<path d=\"M7 19C4.23858 19 2 16.7614 2 14C2 11.4673 3.88316 9.37436 6.32568 9.04508C7.13649 6.69118 9.37075 5 12 5C15.3137 5 18 7.68629 18 11C20.2091 11 22 12.7909 22 15C22 17.2091 20.2091 19 18 19H7Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "columns":{"source":"assets/central-icons/kanban-view-columns.svg","body":'<rect x="3" y="4" width="18" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 4V20M15 4V20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'},
    "copy":{"source":"figma:CoUmfvn412vzCHe3L5KNul/5159:442","body":"<path d=\"M15 9V3H3V15H9\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M21 9H9V21H21V9Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "user":{"source":"assets/central-icons/filters/person.svg","body":"<path d=\"M15.5 6.5C15.5 8.433 13.933 10 12 10C10.067 10 8.5 8.433 8.5 6.5C8.5 4.567 10.067 3 12 3C13.933 3 15.5 4.567 15.5 6.5Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M12 13C7.8098 13 4.86894 16.0754 4.5 20H19.5C19.1311 16.0754 16.1902 13 12 13Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"},
    "users":{"source":"assets/central-icons/group-2.svg","body":"<path d=\"M10.5 7C10.5 8.65685 9.15685 10 7.5 10C5.84315 10 4.5 8.65685 4.5 7C4.5 5.34315 5.84315 4 7.5 4C9.15685 4 10.5 5.34315 10.5 7Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M19.5 7C19.5 8.65685 18.1569 10 16.5 10C14.8431 10 13.5 8.65685 13.5 7C13.5 5.34315 14.8431 4 16.5 4C18.1569 4 19.5 5.34315 19.5 7Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M1.5 20H13.5C12.8421 10.6667 2.15792 10.6667 1.5 20Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M15.2734 13.1471C18.4597 12.3725 22.1224 14.6568 22.4991 20H17.4992\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "settings":{"source":"assets/central-icons/settings-gear-1.svg","body":"<path d=\"M20 7.49995L12 3L4 7.49992V16.5002L12 20.9999L20 16.4999V7.49995Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\" stroke-linejoin=\"round\"/>\n<path d=\"M12 15C13.6569 15 15 13.6569 15 12C15 10.3431 13.6569 9 12 9C10.3431 9 9 10.3431 9 12C9 13.6569 10.3431 15 12 15Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\" stroke-linejoin=\"round\"/>"},
    "bell":{"source":"assets/central-icons/bell.svg","body":"<path d=\"M4.80754 9.46301C5.20136 5.78731 8.30327 3 12 3C15.6967 3 18.7986 5.78732 19.1925 9.46301L20 17H4L4.80754 9.46301Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M16 17C16 19.2091 14.2091 21 12 21C9.79086 21 8 19.2091 8 17\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "x":{"source":"assets/central-icons/cross-medium.svg","body":"<path d=\"M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>"},
    "trash":{"source":"assets/central-icons/trash-can.svg","body":"<path d=\"M5 6.5L6 21H18L19 6.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 11V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 11V16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M3.5 6H20.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8.07092 5.74621C8.42348 3.89745 10.0485 2.5 12 2.5C13.9515 2.5 15.5765 3.89745 15.9291 5.74621\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "link":{"source":"assets/central-icons/chain-link-1.svg","body":"<path d=\"M13 18L9.5 21.5L2.5 14.5L6 11\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M11 6L14.5 2.5L21.5 9.5L18 13\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M9 15L15 9\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "mail":{"source":"assets/central-icons/filters/email.svg","body":"<path d=\"M21 5H22C22 4.44772 21.5523 4 21 4V5ZM21 19V20C21.5523 20 22 19.5523 22 19H21ZM3 5V4C2.44772 4 2 4.44772 2 5H3ZM3 19H2C2 19.5523 2.44772 20 3 20V19ZM21 5H20V19H21H22V5H21ZM3 5V6H21V5V4H3V5ZM3 19H4V5H3H2V19H3ZM21 19V18H3V19V20H21V19Z\" fill=\"currentColor\"/>\n<path d=\"M21 5.63635L12 13L3 5.63635\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"},
    "dollar":{"source":"assets/central-icons/filters/coins.svg","body":"<path d=\"M9 16C5.68629 16 3 13.3137 3 10C3 6.68629 5.68629 4 9 4C11.4597 4 13.5737 5.48012 14.5 7.59829M21 14C21 17.3137 18.3137 20 15 20C12.3841 20 10.1591 18.3259 9.33811 15.9906C9.11911 15.3677 9 14.6978 9 14C9 10.7998 11.5055 8.1847 14.6619 8.00937C14.7738 8.00315 14.8865 8 15 8C18.3137 8 21 10.6863 21 14Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"square\"/>"},
    "search":{"source":"assets/central-icons/magnifying-glass.svg","body":"<path d=\"M11 18C14.866 18 18 14.866 18 11C18 7.13401 14.866 4 11 4C7.13401 4 4 7.13401 4 11C4 14.866 7.13401 18 11 18Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<path d=\"M20 20L16.05 16.05\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>"},
    "chevR":{"source":"assets/central-icons/chevron-right.svg","body":"<path d=\"M9 4L17 12L9 20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "plus":{"source":"assets/central-icons/plus.svg","body":"<path d=\"M12 5V19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n  <path d=\"M5 12H19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "more":{"source":"assets/central-icons/dot-grid-1x3-horizontal.svg","body":"<circle cx=\"5\" cy=\"12\" r=\"1\" fill=\"currentColor\"/><circle cx=\"12\" cy=\"12\" r=\"1\" fill=\"currentColor\"/><circle cx=\"19\" cy=\"12\" r=\"1\" fill=\"currentColor\"/>"},
    "target":{"source":"assets/central-icons/filters/target.svg","body":"<path d=\"M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M17 12C17 14.7614 14.7614 17 12 17C9.23858 17 7 14.7614 7 12C7 9.23858 9.23858 7 12 7C14.7614 7 17 9.23858 17 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path d=\"M13 12C13 12.5523 12.5523 13 12 13C11.4477 13 11 12.5523 11 12C11 11.4477 11.4477 11 12 11C12.5523 11 13 11.4477 13 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"},
    "building":{"source":"assets/central-icons/buildings.svg","body":"<path d=\"M10 9H8\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8 13H10\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M22 19H2\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M20 19V8H14\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M14 19V4H4V19\" stroke=\"currentColor\" stroke-width=\"2\" stroke-miterlimit=\"16\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "check":{"source":"assets/central-icons/filters/check.svg","body":"<path d=\"M5 12.75L10 19L19 5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "clock":{"source":"assets/central-icons/filters/clock.svg","body":"<path d=\"M12 8V12L14.5 14.5M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "calendar":{"source":"assets/central-icons/filters/calendar.svg","body":"<path d=\"M4 5H20V20H4V5Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M4 10H20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M8 5V3\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M16 5V3\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "sortAZ":{"source":"assets/central-icons/filter-descending-sort.svg","body":"<path d=\"M4 6H13M4 12H10M4 18H7M17 5V19M13.5 15.5L17 19L20.5 15.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "columns":{"source":"assets/central-icons/kanban-view-columns.svg","body":"<rect x=\"3\" y=\"4\" width=\"18\" height=\"16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/><path d=\"M9 4V20M15 4V20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "edit":{"source":"figma:CoUmfvn412vzCHe3L5KNul/5753:62211","body":"<path d=\"M16.5 3L21 7.5L18 10.5L7.5 21H3V16.5L13.5 6L16.5 3Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M13.5 6L18 10.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "sparkle":{"source":"figma:CoUmfvn412vzCHe3L5KNul/5645:54267","body":"<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M22 15C17.1389 15 15 17.1389 15 22C15 17.1389 12.8611 15 8 15C12.8611 15 15 12.8611 15 8C15 12.8611 17.1389 15 22 15Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>\n<path fill-rule=\"evenodd\" clip-rule=\"evenodd\" d=\"M11 6.5C7.875 6.5 6.5 7.875 6.5 11C6.5 7.875 5.125 6.5 2 6.5C5.125 6.5 6.5 5.125 6.5 2C6.5 5.125 7.875 6.5 11 6.5Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linejoin=\"round\"/>"},
    "text":{"source":"figma:CoUmfvn412vzCHe3L5KNul/6213:50775","body":"<path d=\"M4 6V4H12H20V6\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M12 20V4\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M10 20H12H14\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "code":{"source":"figma:CoUmfvn412vzCHe3L5KNul/9336:26579","body":"<path d=\"M17 8.00003L21 12L17 16\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M7 16L3 12L7 8.00003\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "key":{"source":"figma:CoUmfvn412vzCHe3L5KNul/6890:62528","body":"<path d=\"M20.5 9.5L21.2809 8.8753C21.0911 8.63809 20.8038 8.5 20.5 8.5V9.5ZM22.5 12L23.2809 12.6247C23.573 12.2595 23.573 11.7405 23.2809 11.3753L22.5 12ZM20.5 14.5V15.5C20.8038 15.5 21.0911 15.3619 21.2809 15.1247L20.5 14.5ZM18 14.5L17.5528 15.3944C17.6916 15.4639 17.8448 15.5 18 15.5V14.5ZM16 13.5L16.4472 12.6056C16.1657 12.4648 15.8343 12.4648 15.5528 12.6056L16 13.5ZM14 14.5V15.5C14.1552 15.5 14.3084 15.4639 14.4472 15.3944L14 14.5ZM11.3311 9.5L10.4655 10.0007C10.6442 10.3097 10.9741 10.5 11.3311 10.5V9.5ZM11.3311 14.5V13.5C10.9741 13.5 10.6442 13.6903 10.4655 13.9993L11.3311 14.5ZM6.5 12C6.5 11.7239 6.72386 11.5 7 11.5V13.5C7.82843 13.5 8.5 12.8284 8.5 12H6.5ZM7 11.5C7.27614 11.5 7.5 11.7239 7.5 12H5.5C5.5 12.8284 6.17157 13.5 7 13.5V11.5ZM7.5 12C7.5 12.2761 7.27614 12.5 7 12.5V10.5C6.17157 10.5 5.5 11.1716 5.5 12H7.5ZM7 12.5C6.72386 12.5 6.5 12.2761 6.5 12H8.5C8.5 11.1716 7.82843 10.5 7 10.5V12.5ZM6.5 13H7.5V11H6.5V13ZM7 16C4.79086 16 3 14.2091 3 12H1C1 15.3137 3.68629 18 7 18V16ZM3 12C3 9.79086 4.79086 8 7 8V6C3.68629 6 1 8.68629 1 12H3ZM19.7191 10.1247L21.7191 12.6247L23.2809 11.3753L21.2809 8.8753L19.7191 10.1247ZM21.7191 11.3753L19.7191 13.8753L21.2809 15.1247L23.2809 12.6247L21.7191 11.3753ZM20.5 13.5H18V15.5H20.5V13.5ZM18.4472 13.6056L16.4472 12.6056L15.5528 14.3944L17.5528 15.3944L18.4472 13.6056ZM15.5528 12.6056L13.5528 13.6056L14.4472 15.3944L16.4472 14.3944L15.5528 12.6056ZM11.3311 10.5H20.5V8.5H11.3311V10.5ZM7 8C8.47931 8 9.77235 8.80251 10.4655 10.0007L12.1967 8.99927C11.1608 7.20848 9.22211 6 7 6V8ZM14 13.5H11.3311V15.5H14V13.5ZM10.4655 13.9993C9.77235 15.1975 8.47931 16 7 16V18C9.22211 18 11.1608 16.7915 12.1967 15.0007L10.4655 13.9993Z\" fill=\"currentColor\"/>"},
    "chevD":{"source":"figma:CoUmfvn412vzCHe3L5KNul/13416:26387","body":"<path d=\"M6 9.5L12 15.5L18 9.5\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "arrowL":{"source":"figma:CoUmfvn412vzCHe3L5KNul/9278:27218","body":"<path d=\"M10 6L4 12L10 18\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M5 12H20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "list":{"source":"figma:CoUmfvn412vzCHe3L5KNul/14188:27216","body":"<path d=\"M10 6L20 6\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<circle cx=\"4.5\" cy=\"6\" r=\"1.5\" fill=\"currentColor\"/>\n<path d=\"M10 12L20 12\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<circle cx=\"4.5\" cy=\"12\" r=\"1.5\" fill=\"currentColor\"/>\n<path d=\"M10 18L20 18\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/>\n<circle cx=\"4.5\" cy=\"18\" r=\"1.5\" fill=\"currentColor\"/>"},
    "arrowU":{"source":"figma:CoUmfvn412vzCHe3L5KNul/9278:27072","body":"<path d=\"M12 5V20\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M6 10L12 4L18 10\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "eye":{"source":"figma:CoUmfvn412vzCHe3L5KNul/6910:63704","body":"<path d=\"M2 12.0001C6.82745 2.66672 17.1725 2.66661 22 11.9999C17.1725 21.3333 6.82745 21.3334 2 12.0001Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "eyeOff":{"source":"figma:CoUmfvn412vzCHe3L5KNul/6910:63765","body":"<path d=\"M10.7424 5.08581C14.9366 4.51215 19.3191 6.81687 22 12C21.4904 12.9851 20.9195 13.8662 20.3 14.6434\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M3.70711 2.29289C3.31658 1.90237 2.68342 1.90237 2.29289 2.29289C1.90237 2.68342 1.90237 3.31658 2.29289 3.70711L3.70711 2.29289ZM20.2929 21.7071C20.6834 22.0976 21.3166 22.0976 21.7071 21.7071C22.0976 21.3166 22.0976 20.6834 21.7071 20.2929L20.2929 21.7071ZM2.29289 3.70711L20.2929 21.7071L21.7071 20.2929L3.70711 2.29289L2.29289 3.70711Z\" fill=\"currentColor\"/>\n<path d=\"M10.3327 10.8948C10.6385 10.4349 10.5136 9.81418 10.0537 9.50839C9.59377 9.20261 8.97305 9.32755 8.66727 9.78745L10.3327 10.8948ZM14.2126 15.3328C14.6725 15.027 14.7974 14.4063 14.4916 13.9463C14.1858 13.4864 13.5651 13.3615 13.1052 13.6673L14.2126 15.3328ZM12 14C10.8954 14 10 13.1046 10 12H8C8 14.2092 9.79086 16 12 16V14ZM10 12C10 11.5897 10.1225 11.211 10.3327 10.8948L8.66727 9.78745C8.24565 10.4216 8 11.1836 8 12H10ZM13.1052 13.6673C12.789 13.8775 12.4103 14 12 14V16C12.8164 16 13.5785 15.7544 14.2126 15.3328L13.1052 13.6673Z\" fill=\"currentColor\"/>\n<path d=\"M6.12816 7C4.54597 8.16112 3.12355 9.8278 2 12.0001C5.4666 18.7023 11.7785 20.5916 16.8492 17.6681\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "roleShield":{"source":"figma:CoUmfvn412vzCHe3L5KNul/5708:57714","body":"<path d=\"M20 5.75L12 3L4 5.75V11.9123C4 16.8848 8 19 12 21.1579C16 19 20 16.8848 20 11.9123V5.75Z\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>\n<path d=\"M9.5 11.75L11 13.25L14.5 9.75\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/>"},
    "grip":{"source":"figma:CoUmfvn412vzCHe3L5KNul/6225:51344","body":"<path d=\"M10 5C10 5.55228 9.55228 6 9 6C8.44772 6 8 5.55228 8 5C8 4.44772 8.44772 4 9 4C9.55228 4 10 4.44772 10 5Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M10 19C10 19.5523 9.55228 20 9 20C8.44772 20 8 19.5523 8 19C8 18.4477 8.44772 18 9 18C9.55228 18 10 18.4477 10 19Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 19C16 19.5523 15.5523 20 15 20C14.4477 20 14 19.5523 14 19C14 18.4477 14.4477 18 15 18C15.5523 18 16 18.4477 16 19Z\" stroke=\"currentColor\" stroke-width=\"2\"/>\n<path d=\"M16 5C16 5.55228 15.5523 6 15 6C14.4477 6 14 5.55228 14 5C14 4.44772 14.4477 4 15 4C15.5523 4 16 4.44772 16 5Z\" stroke=\"currentColor\" stroke-width=\"2\"/>"}
  };
  function I(name,cls='ic sm'){
    const aliases={chevU:'chevD',arrowR:'arrowL',arrowD:'arrowU'};
    const glyph=SETTINGS_CENTRAL_ICONS[aliases[name]||name];
    if(!glyph)throw new Error('Unmapped Settings Central icon: '+name);
    const body=aliases[name]?'<g transform="rotate(180 12 12)">'+glyph.body+'</g>':glyph.body;
    return '<svg class="'+cls+' st-central-icon" data-central-icon="'+name+'" data-central-source="'+glyph.source+'" viewBox="0 0 24 24" fill="none" aria-hidden="true">'+body+'</svg>';
  }
  const root=()=>document.getElementById('settingsRoot');
  const initialMembers=[
    {id:'m1',name:'Dharam Chauhan',email:'dharam@sprouts.ai',roles:['Admin'],status:'Active',last:'Today, 10:42 AM',avatar:'assets/avatars/arun-nair.png'},
    {id:'m2',name:'Marcus Lee',email:'marcus@sprouts.ai',roles:['Billing admin'],status:'Active',last:'Yesterday',avatar:'assets/avatars/mark-sullivan.png'},
    {id:'m3',name:'Anita Rao',email:'anita@sprouts.ai',roles:['Member','ABM manager'],status:'Active',last:'Sep 27',avatar:'assets/avatars/priya-sharma.png'},
    {id:'m4',name:'Sara Klein',email:'sara@sprouts.ai',roles:['User'],status:'Active',last:'Sep 25',avatar:'assets/avatars/sofia-duarte.png'},
    {id:'m5',name:'Devin Park',email:'devin@sprouts.ai',roles:['User'],status:'Invited',last:'Invite sent Sep 28',initials:'DP'},
    {id:'m6',name:'Jordan Wu',email:'jordan@sprouts.ai',roles:['User'],status:'Deactivated',last:'Deactivated Sep 12',initials:'JW'}
  ];
  // Labels, keys and assignments verified against the signed-in GTM product, 2026-09-29.
  const legacyPermissionGroups="About section|tenant.about_section.view=View account about-section|tenant.about_section.manage=Manage about-section preferences\nActivity report|tenant.activity_report.view=View activity reports\nAnalytics|analytics.view=View analytics\nAPI keys|dsp.keys.create=Create DSP API Keys|dsp.keys.manage=Manage DSP API Keys\nBilling|tenant.billing.view=View tenant billing|tenant.billing.manage=Manage tenant billing|dsp.credits.manage=Manage DSP Credits\nBlob storage|tenant.blob_storage.upload=Upload files to blob storage\nCampaigns|campaigns.view=View campaigns\nCompanies|companies.view=View companies\nCompany facts|tenant.company_facts.view=View company facts cache\nCompany lookup|tenant.company_lookup.view=Look up companies\nCompany overview|tenant.company_overview.view=View company overviews|tenant.company_overview.create=Create company overviews\nCompany profile|tenant.company_profile.view=View company profiles\nCompany research level|tenant.company_research_level.manage=Manage account-level research depth\nCompetitor analysis|tenant.competitor_analysis.execute=Run competitor analysis\nCompetitors|tenant.competitors.view=View competitors|tenant.competitors.manage=Manage competitors\nConnectors|tenant.connectors.manage=Manage any connector in tenant|tenant.connectors.view=View connectors & integration status\nContact personalized message|tenant.contact_personalized_message.generate=Generate personalized contact messages\nContact reports|tenant.contact_reports.view=View own contact issue reports & flags|tenant.contact_reports.create=Report an issue on a contact|tenant.contact_reports.manage=Cancel own contact issue reports\nContact segments|tenant.contact_segments.view=View contact segments|tenant.contact_segments.manage=Manage contact segments & membership\nCortex|tenant.cortex.chat=Use Cortex chat|tenant.cortex.suggest=Cortex query suggestions|tenant.cortex.voice=Use Cortex voice/transcription|tenant.cortex.history.view=View Cortex chat history|tenant.cortex.planner.execute=Run Cortex planner jobs|tenant.cortex.planner.view=View Cortex planner runs\nCustomers|tenant.customers.view=View customers|tenant.customers.manage=Manage customers\nDashboards|tenant.dashboards.generate=Generate dashboards\nData|data.view=View data\nDeep intelligence|tenant.deep_intelligence.view=View deep-intelligence feedback|tenant.deep_intelligence.submit=Submit deep-intelligence feedback\nDiscover|tenant.discover.view=Discover/search contacts & accounts\nEnrichment|tenant.enrichment.view=View enrichment sources/config|tenant.enrichment.manage=Save enrichment config|tenant.enrichment.execute=Run contact enrichment\nHR insights|tenant.hr_insights.view=View HR/workforce insights|tenant.hr_insights.manage=Refresh/enrich HR insights\nICP|tenant.icp.view=View ICPs|tenant.icp.manage=Create/update/delete ICPs\nImage generation|tenant.image_generation.execute=Generate images\nImport discover|tenant.import_discover.view=Direct import lookups\nIntegrations|integrations.view=View integrations\nIntent topics|tenant.intent_topics.view=View intent topics|tenant.intent_topics.manage=Manage intent topics\nIntercom|tenant.intercom.verify=Intercom identity verification\nMembers|dsp.members.view=View DSP Members|dsp.members.manage=Manage DSP Members\nMessage|tenant.message.generate=Generate personalized messages|tenant.message.introduction=Generate introduction requests\nNotifications|tenant.notifications.view=View notifications|tenant.notifications.manage=Manage notifications & preferences\nOrg chart|tenant.org_chart.view=View org chart & relationship network|tenant.org_chart.manage=Manage org-chart enrichment/preferences/investors\nOrg filter|tenant.org_filter.view=View saved org filter preferences|tenant.org_filter.manage=Save org filter preferences\nPain points|tenant.pain_points.view=View pain points\nPartnership intelligence|tenant.partnership_intelligence.view=View partnership intelligence|tenant.partnership_intelligence.notes.author=Author partnership-intelligence notes|tenant.partnership_intelligence.notes.manage_others=Modify or delete other users' partnership-intelligence notes\nPartnership personalized message|tenant.partnership_personalized_message.generate=Generate partnership personalized messages|tenant.partnership_personalized_message.view=View partnership personalized messages\nPersona ICP|tenant.persona_icp.view=View persona ICPs|tenant.persona_icp.manage=Create/update/delete persona ICPs\nPlatform|dsp.platform.use=Use the Data Platform|dsp.platform.activate=Activate DSP for the Organisation\nProducts|tenant.products.view=View products|tenant.products.manage=Manage products\nResearch|research.view=View research\nResearch search|tenant.research_search.execute=Run research search\nResearch workflows|tenant.research_workflows.execute=Execute research workflows|tenant.research_workflows.define=Define research workflows / signal templates|tenant.research_workflows.batch=Run batch research workflows\nRoles|tenant.roles.manage=Manage roles|tenant.roles.assign=Assign/revoke tenant roles to users\nSalesforce|tenant.salesforce.view=View Salesforce opportunities/contacts|tenant.salesforce.manage=Sync & manage Salesforce contacts\nSalesforce opportunities|tenant.salesforce_opportunities.view=View Salesforce opportunities\nSegments|tenant.segments.manage=Manage segment research level|tenant.segments.view=View segments & members\nSettings|tenant.settings.manage=Manage org settings\nSignals|tenant.signals.view=View AI signals|tenant.signals.create=Create AI signals|tenant.signals.create_system=Create system-generated AI signals|tenant.signals.update=Update AI signals|tenant.signals.delete=Delete AI signals|tenant.signals.activate=Activate AI signals for companies/segments\nSimilar company|tenant.similar_company.view=Similar-company search\nStarfish|tenant.starfish.view=View Starfish companies\nSystem prompts|tenant.system_prompts.manage=Manage system prompts\nTechnographics|tenant.technographics.view=View technographics|tenant.technographics.refresh=Refresh technographic summary\nTenant docs|tenant.tenant_docs.view=List/download tenant documents|tenant.tenant_docs.manage=Upload/delete tenant documents\nUsers|tenant.users.invite=Invite users|tenant.users.manage=Manage org users|tenant.users.view=View org users|users.view=View workspace users\nWiki|tenant.wiki.view=View wiki documents|tenant.wiki.manage=Edit wiki sections\nWorkspace|workspace.view=View workspace\nWorkspaces|tenant.workspaces.create=Create workspaces".split('\n').map(line=>{
    const [name,...items]=line.split('|');
    const [icon,tone]=/billing/i.test(name)?['dollar','amber']:/message|mail/i.test(name)?['mail','orange']:/notification|signal|activity/i.test(name)?['bell','amber']:/user|member|contact|customer|HR|org chart/i.test(name)?['users','green']:/intelligence|cortex|generation|research|enrichment/i.test(name)?['sparkle','purple']:/API|platform|storage|data/i.test(name)?['code','slate']:/integration|connector|salesforce|intercom/i.test(name)?['link','slate']:/role|setting|prompt/i.test(name)?['settings','purple']:['search','blue'];
    return {name,icon,tone,permissions:items.map(item=>{const [key,label]=item.split('=');return {key,label}})};
  });
  // The 111 existing service keys remain intact. The ten rows below are a
  // prototype presentation layer, not an authorization migration.
  const allPermissions=legacyPermissionGroups.flatMap(g=>g.permissions);
  const permissionCount=allPermissions.length;
  const groupSpecs=[
    ['Discover','search','blue','Discover,Similar company,Company lookup,Import discover,Org filter,Research search'],
    ['Prospects','users','green','Companies,Customers,Segments,Contact segments,Enrichment,Signals,Contact reports,Message,Contact personalized message'],
    ['Account Intelligence','sparkle','purple','Deep intelligence,Company overview,Company profile,About section,Competitor analysis,Org chart,Technographics,HR insights,Pain points,Research,Research workflows,Salesforce opportunities'],
    ['Website Visitors','eye','blue',''],
    ['Agents','sparkle','purple',''],
    ['Savant','sparkle','purple','Cortex,Dashboards'],
    ['Personalization','target','blue','ICP,Persona ICP,Intent topics,Products,Tenant docs,Wiki'],
    ['Connectors','link','slate','Connectors,Integrations,Salesforce'],
    ['Administration','settings','purple','Users,Members,Roles,Settings,Notifications,Workspace,Activity report,Analytics,API keys,Competitors'],
    ['Billing & Credits','dollar','amber','Billing']
  ];
  const virtualPermissions={
    'Website Visitors':[['prototype.visitors.view','View website visitors'],['prototype.visitors.manage','Manage visitor settings']],
    Agents:[['prototype.agents.view','View agents'],['prototype.agents.manage','Create and manage agents']]
  };
  const advancedKeys=new Set(['tenant.technographics.refresh','tenant.hr_insights.manage','tenant.enrichment.execute','tenant.research_workflows.execute','tenant.research_workflows.batch','tenant.cortex.voice','tenant.roles.assign','tenant.signals.delete','tenant.import_discover.view']);
  const hiddenKeys=new Set(['tenant.signals.create_system','tenant.cortex.voice','dsp.keys.create','dsp.keys.manage']);
  const permissionGroups=groupSpecs.map(([name,icon,tone,names])=>({name,icon,tone,permissions:[...names.split(',').filter(Boolean).flatMap(module=>legacyPermissionGroups.find(g=>g.name===module)?.permissions||[]),...(virtualPermissions[name]||[]).map(([key,label])=>({key,label,prototype:true}))].map(p=>({...p,advanced:advancedKeys.has(p.key),hidden:hiddenKeys.has(p.key)}))}));
  const knownPermissions=[...allPermissions,...permissionGroups.flatMap(g=>g.permissions.filter(p=>p.prototype))];
  const visiblePermissionKeys=new Set(permissionGroups.flatMap(g=>g.permissions.filter(p=>!p.hidden).map(p=>p.key)));
  const legacyAccessKeys=allPermissions.filter(p=>!visiblePermissionKeys.has(p.key)).map(p=>p.key);
  const legacyAccessCount=role=>role.permissions.filter(key=>legacyAccessKeys.includes(key)).length;
  const groupFor=name=>permissionGroups.find(g=>g.name===name);
  const fullPlatformPermissions=[...new Set(knownPermissions.map(p=>p.key))];
  const billingPermissionKeys=new Set(groupFor('Billing & Credits').permissions.map(p=>p.key));
  const isReadPermission=p=>/\.(view|read|list|get|search)$/.test(p.key)||p.key==='tenant.research_search.execute';
  const levelKeys=(group,level)=>level==='none'?[]:group.permissions.filter(p=>!p.hidden&&!p.advanced&&(level==='full'||isReadPermission(p))).map(p=>p.key);
  const presetPermissions=levels=>[...new Set(Object.entries(levels).flatMap(([name,level])=>levelKeys(groupFor(name),level)))];
  const userLevels={'Discover':'full','Prospects':'full','Account Intelligence':'full','Website Visitors':'read','Agents':'read','Savant':'full','Personalization':'read','Connectors':'read'};
  const accountTabs=['Overview','About','Competitors','Org chart','Technographics','HR insights','Pain points','Research','Salesforce opportunities'];
  const roleDefinitions=[
    {id:'admin',name:'Admin',key:'admin',description:'System role · workspace administration',kind:'System',status:'Active',tone:'indigo',permissions:fullPlatformPermissions.filter(key=>!billingPermissionKeys.has(key))},
    {id:'member',name:'Tenant Member',key:'tenant_member',description:'Legacy role · existing assignments preserved',kind:'System',status:'Active',tone:'cyan',permissions:allPermissions.filter(p=>p.key.startsWith('tenant.contact_reports.')).map(p=>p.key)},
    {id:'user',name:'User',key:'user',description:'System role · day-to-day work',kind:'System',status:'Active',tone:'indigo',permissions:presetPermissions(userLevels)}
  ];
  initialMembers.forEach(m=>{m.roles=m.id==='m1'?['Admin']:['User']});
  const exclusions=[
    {id:'e1',type:'Domain',value:'competitor.com',reason:'Direct competitor',owner:'Dharam Chauhan',date:'Mar 14, 2026'},
    {id:'e2',type:'Domain',value:'gmail.com',reason:'Free email provider',owner:'System',date:'Jan 08, 2026'},
    {id:'e3',type:'Account',value:'Acme Corp',reason:'Current customer',owner:'Marcus Lee',date:'Feb 22, 2026'},
    {id:'e4',type:'Domain',value:'oldvendor.io',reason:'Contact request',owner:'Anita Rao',date:'Apr 03, 2026'},
    {id:'e5',type:'Keyword',value:'student',reason:'Out-of-ICP title',owner:'System',date:'Jan 18, 2026'}
  ];
  // Production exposes these four notification types. Channel matrix was explicitly requested.
  const notices=['Process','State Change','Other Intelligence','Event'].map((name,i)=>({id:'type-'+i,name,copy:'',channels:{app:true,email:false,slack:false,teams:false}}));
  const state={previewRole:'Admin',fieldCategory:'All',fieldQuery:'',competitorQuery:'',switches:{},navQuery:'',editorQuery:'',section:'account',memberFilter:'All',memberQuery:'',roleQuery:'',roleOpen:null,permissionQuery:'',exclusionQuery:'',exclusionType:'All',members:structuredClone(initialMembers),roles:structuredClone(roleDefinitions),exclusions:structuredClone(exclusions),notices:structuredClone(notices),editor:null,modal:null};
  const notificationCatalog=[
    ['discovery-ready','Global Search','Search results ready','A requested search has finished.'],
    ['visitor-match','Website Visitors','New account identified','A website visit is matched to an account.'],
    ['prospect-change','Prospects','Score or status changes','A prospect’s score or qualification status changes.'],
    ['prospect-signal','Prospects','New buying signals','New intent or account intelligence is available.'],
    ['enrichment-ready','Enrichment','Enrichment complete','Requested account or contact enrichment has finished.'],
    ['campaign-reply','Campaigns','New replies','A contact replies to an outreach message.'],
    ['campaign-attention','Campaigns','Campaign needs attention','A campaign is paused or needs your review.'],
    ['agent-ready','Agents','Run complete','An agent finishes its scheduled work.'],
    ['agent-approval','Agents','Approval needed','An agent is waiting for your review.'],
    ['team-change','Team members','Membership and role changes','Invitations, role changes and deactivations.']
  ];
  const notificationPrefs={enabled:true,channels:{email:true,app:true},dnd:{enabled:false,start:'22:00',end:'08:00'},items:Object.fromEntries(notificationCatalog.map(([id])=>[id,{email:false,app:true}]))};
  state.notificationQuery='';
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-notifications-v1')||'null');if(saved){if(typeof saved.enabled==='boolean')notificationPrefs.enabled=saved.enabled;for(const c of ['email','app']){if(typeof saved.channels?.[c]==='boolean')notificationPrefs.channels[c]=saved.channels[c];for(const [id] of notificationCatalog)if(typeof saved.items?.[id]?.[c]==='boolean')notificationPrefs.items[id][c]=saved.items[id][c];}if(saved.dnd&&/^([01]\d|2[0-3]):[0-5]\d$/.test(saved.dnd.start)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(saved.dnd.end)&&saved.dnd.start!==saved.dnd.end)notificationPrefs.dnd={enabled:!!saved.dnd.enabled,start:saved.dnd.start,end:saved.dnd.end};}}catch{}
  function persistNotifications(){try{localStorage.setItem('sprouts-settings-notifications-v1',JSON.stringify(notificationPrefs));}catch{toast('Could not save notification preferences.');return;}if(window.SproutsGetStarted)renderNav();}
  function notificationSwitch(on,label,attrs,disabled=false){return '<button type="button" class="st-switch '+(on?'on':'')+'" role="switch" aria-checked="'+on+'" aria-label="'+E(label)+'" '+attrs+(disabled?' disabled':'')+'><span></span></button>';}
  function notificationDelivery(id,channel){return notificationPrefs.enabled&&notificationPrefs.channels[channel]&&notificationPrefs.items[id][channel];}
  function notificationAction(action,button){
    if(action==='notification-all'){notificationPrefs.enabled=!notificationPrefs.enabled;persistNotifications();draw();return true;}
    if(action==='notification-channel'){if(!notificationPrefs.enabled)return true;const c=button.dataset.channel;notificationPrefs.channels[c]=!notificationPrefs.channels[c];persistNotifications();draw();return true;}
    if(action==='notification-item'){const c=button.dataset.channel;if(!notificationPrefs.enabled||!notificationPrefs.channels[c])return true;notificationPrefs.items[button.dataset.id][c]=!notificationPrefs.items[button.dataset.id][c];persistNotifications();draw();return true;}
    if(action==='notification-dnd'){notificationPrefs.dnd.enabled=!notificationPrefs.dnd.enabled;persistNotifications();draw();return true;}
    if(action==='notification-schedule'){state.modal={type:'notification-dnd'};draw();return true;}
    if(action==='notification-save-schedule'){const start=document.querySelector('[data-dnd="start"]').value,end=document.querySelector('[data-dnd="end"]').value;if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(start)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(end)||start===end){teamError('Choose different valid start and end times.');return true;}Object.assign(notificationPrefs.dnd,{start,end});persistNotifications();state.modal=null;draw();return true;}
    return false;
  }
  document.addEventListener('input',e=>{if(e.target.dataset.stInput==='notification-search'){state.notificationQuery=e.target.value;draw('[data-st-input="notification-search"]');}});
  function notificationSettings(){
    const p=notificationPrefs,q=state.notificationQuery.trim().toLowerCase(),rows=notificationCatalog.filter(row=>row.join(' ').toLowerCase().includes(q)),modules=[...new Set(rows.map(row=>row[1]))];
    return header('Notifications','Choose what reaches you and where.')+'<section class="st-notification-controls"><div class="st-setting-row"><div><strong>Allow notifications</strong><span>Turn off all channels without losing your preferences.</span></div>'+notificationSwitch(p.enabled,'Allow notifications','data-st="notification-all"')+'</div><div class="st-notification-channels">'+[['email','Email'],['app','In-app']].map(([key,label])=>'<div><span>'+I(key==='email'?'mail':'cloud')+'<strong>'+label+'</strong></span>'+notificationSwitch(p.enabled&&p.channels[key],label+' notifications','data-st="notification-channel" data-channel="'+key+'"',!p.enabled)+'</div>').join('')+'</div><div class="st-setting-row"><div class="st-notification-dnd-copy">'+I('moon')+'<div><strong>Do Not Disturb</strong><span>'+(p.dnd.enabled?'Daily, '+p.dnd.start+'–'+p.dnd.end+' · '+E((window.SproutsProfile?.get().timezone||'Asia/Kolkata')):'Pause both channels during your quiet hours.')+'</span></div></div><div class="st-notification-dnd-actions"><button class="btn ghost sm" data-st="notification-schedule">'+I('clock')+' Set schedule</button>'+notificationSwitch(p.dnd.enabled,'Do Not Disturb','data-st="notification-dnd"')+'</div></div></section>'+(!p.enabled?'<p class="st-feedback" role="status">All notifications are off. Your individual preferences are saved.</p>':'')+'<label class="st-search st-role-search">'+I('search')+'<input data-st-input="notification-search" aria-label="Search notifications" placeholder="Search notifications" value="'+E(state.notificationQuery)+'"></label><div class="st-notification-matrix"><div class="st-notification-heading"><span>Notification</span><span>'+I('mail')+'Email</span><span>'+I('cloud')+'In-app</span></div>'+modules.map(module=>'<section><h2>'+E(module)+'</h2>'+rows.filter(row=>row[1]===module).map(([id,,name,copy])=>'<div class="st-notification-event"><div><strong>'+E(name)+'</strong><p>'+E(copy)+'</p></div>'+['email','app'].map(channel=>notificationSwitch(notificationDelivery(id,channel),name+' via '+(channel==='app'?'In-app':'Email'),'data-st="notification-item" data-id="'+id+'" data-channel="'+channel+'"',!p.enabled||!p.channels[channel])).join('')+'</div>').join('')+'</section>').join('')+(!rows.length?'<div class="st-empty"><strong>No notifications found</strong><span>Try a module or notification name.</span></div>':'')+'</div>';
  }

  // Country calling codes: google/libphonenumber PhoneNumberMetadata.xml (2026-09-30).
  const phoneCountries=[["AC","247"],["AD","376"],["AE","971"],["AF","93"],["AG","1"],["AI","1"],["AL","355"],["AM","374"],["AO","244"],["AR","54"],["AS","1"],["AT","43"],["AU","61"],["AW","297"],["AX","358"],["AZ","994"],["BA","387"],["BB","1"],["BD","880"],["BE","32"],["BF","226"],["BG","359"],["BH","973"],["BI","257"],["BJ","229"],["BL","590"],["BM","1"],["BN","673"],["BO","591"],["BQ","599"],["BR","55"],["BS","1"],["BT","975"],["BW","267"],["BY","375"],["BZ","501"],["CA","1"],["CC","61"],["CD","243"],["CF","236"],["CG","242"],["CH","41"],["CI","225"],["CK","682"],["CL","56"],["CM","237"],["CN","86"],["CO","57"],["CR","506"],["CU","53"],["CV","238"],["CW","599"],["CX","61"],["CY","357"],["CZ","420"],["DE","49"],["DJ","253"],["DK","45"],["DM","1"],["DO","1"],["DZ","213"],["EC","593"],["EE","372"],["EG","20"],["EH","212"],["ER","291"],["ES","34"],["ET","251"],["FI","358"],["FJ","679"],["FK","500"],["FM","691"],["FO","298"],["FR","33"],["GA","241"],["GB","44"],["GD","1"],["GE","995"],["GF","594"],["GG","44"],["GH","233"],["GI","350"],["GL","299"],["GM","220"],["GN","224"],["GP","590"],["GQ","240"],["GR","30"],["GT","502"],["GU","1"],["GW","245"],["GY","592"],["HK","852"],["HN","504"],["HR","385"],["HT","509"],["HU","36"],["ID","62"],["IE","353"],["IL","972"],["IM","44"],["IN","91"],["IO","246"],["IQ","964"],["IR","98"],["IS","354"],["IT","39"],["JE","44"],["JM","1"],["JO","962"],["JP","81"],["KE","254"],["KG","996"],["KH","855"],["KI","686"],["KM","269"],["KN","1"],["KP","850"],["KR","82"],["KW","965"],["KY","1"],["KZ","7"],["LA","856"],["LB","961"],["LC","1"],["LI","423"],["LK","94"],["LR","231"],["LS","266"],["LT","370"],["LU","352"],["LV","371"],["LY","218"],["MA","212"],["MC","377"],["MD","373"],["ME","382"],["MF","590"],["MG","261"],["MH","692"],["MK","389"],["ML","223"],["MM","95"],["MN","976"],["MO","853"],["MP","1"],["MQ","596"],["MR","222"],["MS","1"],["MT","356"],["MU","230"],["MV","960"],["MW","265"],["MX","52"],["MY","60"],["MZ","258"],["NA","264"],["NC","687"],["NE","227"],["NF","672"],["NG","234"],["NI","505"],["NL","31"],["NO","47"],["NP","977"],["NR","674"],["NU","683"],["NZ","64"],["OM","968"],["PA","507"],["PE","51"],["PF","689"],["PG","675"],["PH","63"],["PK","92"],["PL","48"],["PM","508"],["PR","1"],["PS","970"],["PT","351"],["PW","680"],["PY","595"],["QA","974"],["RE","262"],["RO","40"],["RS","381"],["RU","7"],["RW","250"],["SA","966"],["SB","677"],["SC","248"],["SD","249"],["SE","46"],["SG","65"],["SH","290"],["SI","386"],["SJ","47"],["SK","421"],["SL","232"],["SM","378"],["SN","221"],["SO","252"],["SR","597"],["SS","211"],["ST","239"],["SV","503"],["SX","1"],["SY","963"],["SZ","268"],["TA","290"],["TC","1"],["TD","235"],["TG","228"],["TH","66"],["TJ","992"],["TK","690"],["TL","670"],["TM","993"],["TN","216"],["TO","676"],["TR","90"],["TT","1"],["TV","688"],["TW","886"],["TZ","255"],["UA","380"],["UG","256"],["US","1"],["UY","598"],["UZ","998"],["VA","39"],["VC","1"],["VE","58"],["VG","1"],["VI","1"],["VN","84"],["VU","678"],["WF","681"],["WS","685"],["XK","383"],["YE","967"],["YT","262"],["ZA","27"],["ZM","260"],["ZW","263"]].map(([id,code])=>({id,code,name:new Intl.DisplayNames(['en'],{type:'region'}).of(id)})).sort((a,b)=>a.name.localeCompare(b.name));
  const countryFor=id=>phoneCountries.find(c=>c.id===id)||phoneCountries.find(c=>c.id==='IN');
  const flag=id=>String.fromCodePoint(...[...id].map(c=>127397+c.charCodeAt(0)));
  // Unicode CLDR windowsZones: one representative IANA zone per system time-zone choice.
  const timeZones=[["Etc/GMT+12","Dateline Standard Time"],["Etc/GMT+11","UTC-11"],["America/Adak","Aleutian Standard Time"],["Pacific/Honolulu","Hawaiian Standard Time"],["Pacific/Marquesas","Marquesas Standard Time"],["America/Anchorage","Alaskan Standard Time"],["Etc/GMT+9","UTC-09"],["America/Tijuana","Pacific Standard Time (Mexico)"],["Etc/GMT+8","UTC-08"],["America/Los_Angeles","Pacific Standard Time"],["America/Phoenix","US Mountain Standard Time"],["America/Mazatlan","Mountain Standard Time (Mexico)"],["America/Denver","Mountain Standard Time"],["America/Whitehorse","Yukon Standard Time"],["America/Guatemala","Central America Standard Time"],["America/Chicago","Central Standard Time"],["Pacific/Easter","Easter Island Standard Time"],["America/Mexico_City","Central Standard Time (Mexico)"],["America/Regina","Canada Central Standard Time"],["America/Bogota","SA Pacific Standard Time"],["America/Cancun","Eastern Standard Time (Mexico)"],["America/New_York","Eastern Standard Time"],["America/Port-au-Prince","Haiti Standard Time"],["America/Havana","Cuba Standard Time"],["America/Indianapolis","US Eastern Standard Time"],["America/Grand_Turk","Turks And Caicos Standard Time"],["America/Asuncion","Paraguay Standard Time"],["America/Halifax","Atlantic Standard Time"],["America/Caracas","Venezuela Standard Time"],["America/Cuiaba","Central Brazilian Standard Time"],["America/La_Paz","SA Western Standard Time"],["America/Santiago","Pacific SA Standard Time"],["America/St_Johns","Newfoundland Standard Time"],["America/Araguaina","Tocantins Standard Time"],["America/Sao_Paulo","E. South America Standard Time"],["America/Cayenne","SA Eastern Standard Time"],["America/Buenos_Aires","Argentina Standard Time"],["America/Godthab","Greenland Standard Time"],["America/Montevideo","Montevideo Standard Time"],["America/Punta_Arenas","Magallanes Standard Time"],["America/Miquelon","Saint Pierre Standard Time"],["America/Bahia","Bahia Standard Time"],["Etc/GMT+2","UTC-02"],["Atlantic/Azores","Azores Standard Time"],["Atlantic/Cape_Verde","Cape Verde Standard Time"],["UTC","UTC"],["Europe/London","GMT Standard Time"],["Atlantic/Reykjavik","Greenwich Standard Time"],["Africa/Sao_Tome","Sao Tome Standard Time"],["Africa/Casablanca","Morocco Standard Time"],["Europe/Berlin","W. Europe Standard Time"],["Europe/Budapest","Central Europe Standard Time"],["Europe/Paris","Romance Standard Time"],["Europe/Warsaw","Central European Standard Time"],["Africa/Lagos","W. Central Africa Standard Time"],["Asia/Amman","Jordan Standard Time"],["Europe/Bucharest","GTB Standard Time"],["Asia/Beirut","Middle East Standard Time"],["Africa/Cairo","Egypt Standard Time"],["Europe/Chisinau","E. Europe Standard Time"],["Asia/Damascus","Syria Standard Time"],["Asia/Hebron","West Bank Standard Time"],["Africa/Johannesburg","South Africa Standard Time"],["Europe/Kyiv","FLE Standard Time"],["Asia/Jerusalem","Israel Standard Time"],["Africa/Juba","South Sudan Standard Time"],["Europe/Kaliningrad","Kaliningrad Standard Time"],["Africa/Khartoum","Sudan Standard Time"],["Africa/Tripoli","Libya Standard Time"],["Africa/Windhoek","Namibia Standard Time"],["Asia/Baghdad","Arabic Standard Time"],["Europe/Istanbul","Turkey Standard Time"],["Asia/Riyadh","Arab Standard Time"],["Europe/Minsk","Belarus Standard Time"],["Europe/Moscow","Russian Standard Time"],["Africa/Nairobi","E. Africa Standard Time"],["Asia/Tehran","Iran Standard Time"],["Asia/Dubai","Arabian Standard Time"],["Europe/Astrakhan","Astrakhan Standard Time"],["Asia/Baku","Azerbaijan Standard Time"],["Europe/Samara","Russia Time Zone 3"],["Indian/Mauritius","Mauritius Standard Time"],["Europe/Saratov","Saratov Standard Time"],["Asia/Tbilisi","Georgian Standard Time"],["Europe/Volgograd","Volgograd Standard Time"],["Asia/Yerevan","Caucasus Standard Time"],["Asia/Kabul","Afghanistan Standard Time"],["Asia/Tashkent","West Asia Standard Time"],["Asia/Yekaterinburg","Ekaterinburg Standard Time"],["Asia/Karachi","Pakistan Standard Time"],["Asia/Qyzylorda","Qyzylorda Standard Time"],["Asia/Kolkata","India Standard Time"],["Asia/Colombo","Sri Lanka Standard Time"],["Asia/Kathmandu","Nepal Standard Time"],["Asia/Bishkek","Central Asia Standard Time"],["Asia/Dhaka","Bangladesh Standard Time"],["Asia/Omsk","Omsk Standard Time"],["Asia/Yangon","Myanmar Standard Time"],["Asia/Bangkok","SE Asia Standard Time"],["Asia/Barnaul","Altai Standard Time"],["Asia/Hovd","W. Mongolia Standard Time"],["Asia/Krasnoyarsk","North Asia Standard Time"],["Asia/Novosibirsk","N. Central Asia Standard Time"],["Asia/Tomsk","Tomsk Standard Time"],["Asia/Shanghai","China Standard Time"],["Asia/Irkutsk","North Asia East Standard Time"],["Asia/Singapore","Singapore Standard Time"],["Australia/Perth","W. Australia Standard Time"],["Asia/Taipei","Taipei Standard Time"],["Asia/Ulaanbaatar","Ulaanbaatar Standard Time"],["Australia/Eucla","Aus Central W. Standard Time"],["Asia/Chita","Transbaikal Standard Time"],["Asia/Tokyo","Tokyo Standard Time"],["Asia/Pyongyang","North Korea Standard Time"],["Asia/Seoul","Korea Standard Time"],["Asia/Yakutsk","Yakutsk Standard Time"],["Australia/Adelaide","Cen. Australia Standard Time"],["Australia/Darwin","AUS Central Standard Time"],["Australia/Brisbane","E. Australia Standard Time"],["Australia/Sydney","AUS Eastern Standard Time"],["Pacific/Port_Moresby","West Pacific Standard Time"],["Australia/Hobart","Tasmania Standard Time"],["Asia/Vladivostok","Vladivostok Standard Time"],["Australia/Lord_Howe","Lord Howe Standard Time"],["Pacific/Bougainville","Bougainville Standard Time"],["Asia/Srednekolymsk","Russia Time Zone 10"],["Asia/Magadan","Magadan Standard Time"],["Pacific/Norfolk","Norfolk Standard Time"],["Asia/Sakhalin","Sakhalin Standard Time"],["Pacific/Guadalcanal","Central Pacific Standard Time"],["Asia/Kamchatka","Russia Time Zone 11"],["Pacific/Auckland","New Zealand Standard Time"],["Etc/GMT-12","UTC+12"],["Pacific/Fiji","Fiji Standard Time"],["Pacific/Chatham","Chatham Islands Standard Time"],["Etc/GMT-13","UTC+13"],["Pacific/Tongatapu","Tonga Standard Time"],["Pacific/Apia","Samoa Standard Time"],["Pacific/Kiritimati","Line Islands Standard Time"]];
  function zoneOption(id,name=''){
    const offset=new Intl.DateTimeFormat('en',{timeZone:id,timeZoneName:'longOffset'}).formatToParts(new Date()).find(p=>p.type==='timeZoneName').value.replace('GMT','UTC');
    const city=id==='UTC'?'Coordinated Universal Time':id.startsWith('Etc/')?name:id.split('/').at(-1).replaceAll('_',' ');
    const parts=offset.match(/UTC([+-])(\d\d):(\d\d)/);
    const order=parts?(parts[1]==='-'?-1:1)*(Number(parts[2])*60+Number(parts[3])):0;
    return {value:id,label:city,leading:'',meta:offset,keywords:id+' '+name,order};
  }
  const choiceValue=(type,value)=>type==='key-env'?(value==='live'?'Live':'Test'):type.startsWith('provider-')?(enrichmentOptions(type).find(o=>o.value===value)?.label||'Choose provider'):type==='exclusion-reason'?(value||'Choose a reason'):type==='role'?(state.roles.find(r=>r.id===value)?.name||'Choose role'):type==='country'?flag(countryFor(value).id)+' +'+countryFor(value).code:zoneOption(value,timeZones.find(z=>z[0]===value)?.[1]).label+' ('+zoneOption(value).meta+')';
  function choiceField(type,field,value,label){
    return '<div class="st-choice" data-choice-type="'+type+'"><input type="hidden" data-st-field="'+field+'" value="'+E(value)+'"><button type="button" class="st-choice-trigger" data-st="open-choice" aria-label="'+E(label)+': '+E(type==='role'?choiceValue(type,value):type==='country'?countryFor(value).name+' +'+countryFor(value).code:value)+'" aria-haspopup="listbox" aria-expanded="false"><span>'+E(choiceValue(type,value))+'</span>'+I('chevD')+'</button></div>';
  }
  let choiceAnchor=null;
  function closeChoice(restore=false){
    document.querySelector('.st-choice-menu')?.remove();
    if(choiceAnchor){choiceAnchor.setAttribute('aria-expanded','false');if(restore)choiceAnchor.focus();}
    choiceAnchor=null;
  }
  function choiceOptions(query=''){
    if(!choiceAnchor)return;
    const wrap=choiceAnchor.closest('.st-choice'),type=wrap.dataset.choiceType,value=wrap.querySelector('input').value,q=query.toLowerCase().trim();
    const options=type==='key-env'?[{value:'test',label:'Test',meta:'Development'},{value:'live',label:'Live',meta:'Production'}]:type.startsWith('provider-')?enrichmentOptions(type):type==='exclusion-reason'?[...new Set([...exclusionReasons,...(value?[value]:[])])].map(x=>({value:x,label:x,meta:''})):type==='role'?memberRoleOptions():type==='country'?phoneCountries.map(c=>({value:c.id,label:c.name,leading:flag(c.id),meta:'+'+c.code})):[...timeZones,...(timeZones.some(z=>z[0]===value)?[]:[[value,'']])].map(([id,name])=>zoneOption(id,name)).sort((a,b)=>a.order-b.order||a.label.localeCompare(b.label));
    const matches=options.filter(o=>(o.label+' '+o.value+' '+o.meta+' '+(o.keywords||'')).toLowerCase().includes(q));
    document.querySelector('.st-choice-options').innerHTML=matches.map(o=>'<button type="button" class="pop-item'+(o.value===value?' on':'')+'" role="option" aria-selected="'+(o.value===value)+'" data-st="choose-value" data-value="'+E(o.value)+'">'+(o.leading?'<span class="st-country-flag" aria-hidden="true">'+o.leading+'</span>':'')+'<span class="q">'+E(o.label)+'</span><span class="rt">'+E(o.meta)+'</span><span class="st-choice-check">'+(o.value===value?I('check'):'')+'</span></button>').join('')||'<p class="st-choice-empty" role="status">No matches found</p>';
  }
  function openChoice(button){
    const same=choiceAnchor===button;closeChoice();if(same)return;
    choiceAnchor=button;button.setAttribute('aria-expanded','true');
    const keyEnv=button.closest('.st-choice').dataset.choiceType==='key-env',provider=button.closest('.st-choice').dataset.choiceType.startsWith('provider-'),reason=button.closest('.st-choice').dataset.choiceType==='exclusion-reason',country=button.closest('.st-choice').dataset.choiceType==='country',role=button.closest('.st-choice').dataset.choiceType==='role';
    document.querySelector('.st-overlay').insertAdjacentHTML('beforeend','<div class="pop st-choice-menu"><label class="pop-search">'+I('search')+'<input data-st-input="choice-search" aria-label="'+(keyEnv?'Search environments':provider?'Search options':reason?'Search reasons':country?'Search countries or calling codes':role?'Search roles':'Search time zones')+'" placeholder="'+(keyEnv?'Search environments':provider?'Search options':reason?'Search reasons':country?'Search countries or calling codes':role?'Search roles':'Search time zones')+'"></label><div class="st-choice-options" role="listbox" aria-label="'+(keyEnv?'Environments':provider?'Options':reason?'Reasons':country?'Countries':role?'Roles':'Time zones')+'"></div></div>');
    choiceOptions();
    const menu=document.querySelector('.st-choice-menu'),r=button.getBoundingClientRect(),width=Math.min(country?320:r.width,window.innerWidth-24),below=window.innerHeight-r.bottom-16,above=r.top-16,up=below<240&&above>below,height=Math.min(280,up?above:below);
    Object.assign(menu.style,{left:Math.max(12,Math.min(r.left,window.innerWidth-width-12))+'px',width:width+'px',maxHeight:height+'px',top:up?'auto':r.bottom+4+'px',bottom:up?window.innerHeight-r.top+4+'px':'auto'});
    menu.querySelector('input').focus();
  }
  document.addEventListener('pointerdown',e=>{if(choiceAnchor&&!e.target.closest('.st-choice-menu,.st-choice'))closeChoice();});
  document.addEventListener('scroll',e=>{if(choiceAnchor&&!e.target.closest?.('.st-choice-menu'))closeChoice();},true);
  window.addEventListener?.('resize',()=>closeChoice());

  const billingFields=[['address','Address'],['city','City'],['region','State / region'],['country','Country'],['postcode','Postal code']];
  const accountDetails={workspace:'Sprouts AI',timezone:'Asia/Kolkata',phone:'',phoneCountry:'IN',ownerName:'Dharam Chauhan',ownerEmail:'dharam@sprouts.ai',billing:{}};
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-account-v1')||'null');if(saved&&typeof saved==='object'){for(const key of ['workspace','timezone','phone','phoneCountry'])if(typeof saved[key]==='string')accountDetails[key]=saved[key];for(const [key] of billingFields)if(typeof saved.billing?.[key]==='string')accountDetails.billing[key]=saved.billing[key];}}catch{}
  function saveAccountDetails(){try{localStorage.setItem('sprouts-settings-account-v1',JSON.stringify(accountDetails));return true}catch{toast('Could not save locally. Please try again.');return false}}

  state.teamView='members';state.memberActivity=[];
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-team-v1')||'null');if(saved&&Array.isArray(saved.members)&&saved.members.length&&saved.members.every(m=>m.id&&m.name&&m.email&&Array.isArray(m.roles))){state.members=saved.members;state.memberActivity=Array.isArray(saved.activity)?saved.activity:[];}}catch{}
  function persistTeam(){try{localStorage.setItem('sprouts-settings-team-v1',JSON.stringify({members:state.members,activity:state.memberActivity}));}catch{toast('Changes could not be stored for your next visit.');}}
  // Keep existing grants unchanged; new system roles are prototype templates.
  const legacyMember=state.roles.find(r=>r.id==='member');
  state.roles=state.roles.filter(r=>r.id!=='member');
  state.roles.unshift({id:'owner',name:'Owner',key:'owner',description:'Workspace ownership and full product access',kind:'System',status:'Active',tone:'indigo',permissions:[...fullPlatformPermissions]},
    {id:'billing-admin',name:'Billing Admin',key:'billing_admin',description:'Billing and credit management',kind:'System',status:'Active',tone:'amber',permissions:presetPermissions({'Savant':'full','Billing & Credits':'full'})});
  if(state.members.some(m=>m.roles.includes('Tenant Member')))state.roles.push({...legacyMember,description:'Legacy role · existing assignments preserved'});
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-custom-roles-v1')||'[]');if(Array.isArray(saved))saved.filter(r=>r.kind==='Custom'&&r.id&&r.name&&Array.isArray(r.permissions)).forEach(r=>state.roles.push({...r,permissions:r.permissions.filter(k=>knownPermissions.some(p=>p.key===k)&&!groupFor('Billing & Credits').permissions.some(p=>p.key===k)),tabOverrides:Array.isArray(r.tabOverrides)?r.tabOverrides.filter(t=>accountTabs.includes(t)):[]}));}catch{}
  state.roleTab='permissions';state.roleAdvanced=[];state.roleSubsections=[];
  function persistRoles(){try{localStorage.setItem('sprouts-settings-custom-roles-v1',JSON.stringify(state.roles.filter(r=>r.kind==='Custom')));persistTeam();}catch{toast('Could not save roles for your next visit.');}}
  const roleUsers=role=>state.members.filter(m=>m.roles.includes(role.name)||(role.id==='owner'&&m.email===accountDetails.ownerEmail));
  function moduleMode(group,selected,tabs=[]){const visible=group.permissions.filter(p=>!p.hidden),included=visible.filter(p=>!p.advanced),on=included.filter(p=>selected.has(p.key)).map(p=>p.key),hasAdditional=visible.some(p=>p.advanced&&selected.has(p.key)),matches=level=>{const keys=levelKeys(group,level);return on.length===keys.length&&keys.every(k=>selected.has(k));};return !on.length?(hasAdditional?'custom':'none'):group.name==='Savant'?(matches('full')?'full':'custom'):tabs.length&&group.name==='Account Intelligence'?'custom':matches('full')?'full':matches('read')?'read':'custom';}
  const permissionLabel=p=>p.label.replace(/^Manage tenant /,'Manage ').replace(/^View tenant /,'View ').replace(/ DSP /g,' ');
  const roleGroupCount=role=>permissionGroups.filter(g=>moduleMode(g,new Set(role.permissions),role.tabOverrides||[])!=='none').length;
  function roleModules(selected,editable,query='',tabs=[],showLegacy=true){
    const groups=permissionGroups.filter(g=>!query||[g.name,...g.permissions.filter(p=>!p.hidden).map(permissionLabel),...(g.name==='Account Intelligence'?accountTabs:[])].join(' ').toLowerCase().includes(query.toLowerCase()));
    const retained=[...selected].filter(key=>legacyAccessKeys.includes(key)).length;
    return '<div class="st-access-modules">'+(showLegacy&&retained?'<p class="st-access-note st-access-legacy">Existing technical access is retained outside these product groups.</p>':'')+(editable&&state.editor?.billingOmitted?'<p class="st-access-note st-access-legacy">Billing access stays with Owner and Billing Admin, so it was not copied to this custom role.</p>':'')+(editable&&state.editor?.technicalOmitted?'<p class="st-access-note st-access-legacy">Legacy technical access is not copied into a new custom role.</p>':'')+groups.map(g=>{
      const mode=moduleMode(g,selected,tabs),open=state.roleAdvanced.includes(g.name),billing=g.name==='Billing & Credits',options=g.name==='Savant'||billing?[['none','No access'],['full','Full access']]:[['none','No access'],['read','Read-only'],['full','Full access']];
      const visible=g.permissions.filter(p=>!p.hidden),regular=visible.filter(p=>!p.advanced),additional=visible.filter(p=>p.advanced);
      const checks=items=>items.map(p=>'<label class="st-access-check"><input type="checkbox" data-role-permission="'+E(p.key)+'" '+(selected.has(p.key)?'checked ':'')+(!editable||billing||g.name==='Savant'?'disabled':'')+'><span class="us-checkbox" aria-hidden="true" '+(selected.has(p.key)?'data-checked':'')+'>'+I('check')+'</span><span>'+E(permissionLabel(p))+'</span></label>').join('');
      const subsection=(id,title,summary,body)=>{const expanded=state.roleSubsections.includes(g.name+'|'+id);return '<section class="st-access-subsection"><button type="button" class="st-access-subsection-head" data-st="role-subsection" data-group="'+E(g.name)+'" data-section="'+id+'" aria-expanded="'+expanded+'"><span><strong>'+title+'</strong><small>'+E(summary)+'</small></span>'+I(expanded?'chevU':'chevD')+'</button>'+(expanded?'<div class="st-access-subsection-body">'+body()+'</div>':'')+'</section>';};
      const tabRows=()=>'<div class="st-access-tabs">'+accountTabs.map(tab=>'<div class="st-access-tab"><span>'+E(tab)+'</span><div class="seg st-segments" role="group" aria-label="'+E(tab)+' visibility">'+[['same','Same as module'],['hidden','Hidden']].map(([value,label])=>'<button data-st="role-tab-visibility" data-value="'+value+'" data-tab="'+E(tab)+'" aria-pressed="'+(tabs.includes(tab)===(value==='hidden'))+'" class="'+(tabs.includes(tab)===(value==='hidden')?'on':'')+'" '+(!editable||mode==='none'?'disabled':'')+'>'+label+'</button>').join('')+'</div></div>').join('')+'</div>';
      const details=billing?'<p class="st-access-note">Only Owner and Billing Admin can access billing and credits.</p>':g.name==='Savant'?'<p class="st-access-note">Savant access is either on or off.</p>':subsection('included','Included capabilities',regular.filter(p=>selected.has(p.key)).length+' of '+regular.length+' included',()=>'<div class="st-access-check-grid">'+checks(regular)+'</div>')+(additional.length?subsection('additional','Additional access',additional.filter(p=>selected.has(p.key)).length+' of '+additional.length+' enabled'+(editable&&!additional.some(p=>selected.has(p.key))?' · off by default':''),()=>'<div class="st-access-check-grid">'+checks(additional)+'</div>'):'')+(g.name==='Account Intelligence'?subsection('tabs','Tab visibility',tabs.length?tabs.length+' hidden'+(tabs.length<3?' · '+tabs.join(', '):''):'All tabs follow the group',tabRows):'');
      return '<section class="st-access-module"><div class="st-access-row"><span class="st-module-icon" data-tone="'+g.tone+'">'+I(g.icon)+'</span><strong'+(mode==='custom'?' title="Custom access"':'')+'>'+E(g.name)+(mode==='custom'?'<small class="st-access-custom">Custom</small>':'')+'</strong><div class="seg st-segments" role="group" aria-label="'+E(g.name)+' access">'+options.map(([value,label])=>'<button '+(!editable||billing?'disabled ':'')+'data-st="role-module" data-group="'+E(g.name)+'" data-value="'+value+'" aria-pressed="'+(mode===value)+'" class="'+(mode===value?'on':'')+'">'+label+'</button>').join('')+'</div><button class="btn ghost sm" data-st="role-advanced" data-group="'+E(g.name)+'" aria-expanded="'+open+'">Advanced '+I(open?'chevU':'chevD')+'</button></div>'+(open?'<div class="st-access-details">'+details+'</div>':'')+'</section>';
    }).join('')+(!groups.length?'<p class="st-feedback">No matching modules or permissions.</p>':'')+'</div>';
  }
  function compactRoleDetails(role){const users=roleUsers(role);return '<div class="st-role-details"><div class="st-role-detail-head"><div class="seg st-segments">'+[['permissions','Permissions'],['users','Users ('+users.length+')']].map(([value,label])=>'<button data-st="role-tab" data-value="'+value+'" aria-pressed="'+(state.roleTab===value)+'" class="'+(state.roleTab===value?'on':'')+'">'+label+'</button>').join('')+'</div><div class="st-role-actions">'+(role.kind==='Custom'?'<button class="btn ghost sm" data-st="edit-role" data-id="'+role.id+'">'+I('edit')+' Edit</button>':'<span class="st-readonly">Default role · locked</span>')+'<button class="btn ghost sm" data-st="clone-role" data-id="'+role.id+'">'+I('copy')+' Create duplicate</button></div></div>'+(state.roleTab==='users'?'<div class="st-role-users"><div class="st-role-detail-head"><p class="st-feedback">People with this role</p>'+(role.id!=='owner'?'<button class="btn ghost sm" data-st="role-add-users" data-id="'+role.id+'">'+I('plus')+' Add users</button>':'<span class="st-readonly">Workspace owner</span>')+'</div>'+users.map(m=>'<div class="st-role-user">'+memberAvatar(m)+'<span><strong>'+E(m.name)+'</strong><small>'+E(m.email)+'</small></span>'+badge(m.status,m.status==='Active'?'green':'neutral')+'</div>').join('')+(!users.length?'<p class="st-feedback">No users assigned yet.</p>':'')+'</div>':'<label class="st-search st-role-search">'+I('search')+'<input data-st-input="permission-search" aria-label="Search permissions" placeholder="Search groups or access" value="'+E(state.permissionQuery)+'"></label>'+roleModules(new Set(role.permissions),false,state.permissionQuery,role.tabOverrides||[]))+'</div>';}
  function compactRoleEditor(){return '<div class="st-editor st-compact-role-editor"><header class="st-editor-head"><button class="st-icon-btn" data-st="close-editor" aria-label="Back to roles">'+I('arrowL')+'</button><div><h1>'+(state.editor.id?'Edit custom role':'Create custom role')+'</h1><p>Choose group access. Open Advanced for specific capabilities and tabs.</p></div><div><button class="btn ghost sm" data-st="close-editor">Cancel</button><button class="btn primary sm" data-st="save-role">'+(state.editor.id?'Save changes':'Create role')+'</button></div></header><section class="st-role-fields"><label>Role name<input data-st-field="role-name" value="'+E(state.editor.name)+'" maxlength="80" placeholder="e.g. Sales operations"></label><label>Description<input data-st-field="role-description" value="'+E(state.editor.description)+'" maxlength="200" placeholder="What this role is for"></label></section><div class="st-role-detail-head"><span class="st-readonly">'+permissionGroups.filter(g=>moduleMode(g,state.editor.selected,[...state.editor.tabOverrides])!=='none').length+' groups with access</span><label class="st-search">'+I('search')+'<input data-st-input="editor-permission-search" aria-label="Search access" value="'+E(state.editorQuery)+'" placeholder="Search groups or access"></label></div>'+roleModules(state.editor.selected,true,state.editorQuery,[...state.editor.tabOverrides])+'</div>';}
  function recordMemberActivity(action,member,detail='',actor=state.members.find(m=>m.id==='m1')?.name||'Admin'){
    state.memberActivity.unshift({id:'activity-'+Date.now()+'-'+state.memberActivity.length,actor,action,name:member.name,email:member.email,detail,at:new Date().toISOString()});
  }
  function teamTabs(){return '<div class="seg st-segments st-team-tabs">'+[['members','Members'],['activity','Activity log']].map(([key,label])=>'<button data-st="team-view" data-value="'+key+'" aria-pressed="'+(state.teamView===key)+'" class="'+(state.teamView===key?'on':'')+'">'+label+'</button>').join('')+'</div>';}
  function roleAction(action,button){
    const own=['clone-role','role-tab','role-module','role-tab-visibility','role-advanced','role-subsection','role-add-users','role-save-users','create-role','edit-role','save-role'];
    if(!own.includes(action))return false;
    if(!isAdmin()){toast('Only admins can manage roles.');return true;}
    if(action==='role-tab'){state.roleTab=button.dataset.value;draw();return true;}
    if(action==='role-advanced'){const name=button.dataset.group;const closing=state.roleAdvanced.includes(name);state.roleAdvanced=closing?state.roleAdvanced.filter(n=>n!==name):[...state.roleAdvanced,name];if(closing)state.roleSubsections=state.roleSubsections.filter(key=>!key.startsWith(name+'|'));draw('[data-st="role-advanced"][data-group="'+name+'"]');return true;}
    if(action==='role-subsection'){const key=button.dataset.group+'|'+button.dataset.section;state.roleSubsections=state.roleSubsections.includes(key)?state.roleSubsections.filter(value=>value!==key):[...state.roleSubsections,key];draw('[data-st="role-subsection"][data-group="'+button.dataset.group+'"][data-section="'+button.dataset.section+'"]');return true;}
    if(action==='role-module'){
      if(!state.editor)return true;const g=groupFor(button.dataset.group),level=button.dataset.value;
      if(!g||g.name==='Billing & Credits'||g.name==='Savant'&&level==='read')return true;
      g.permissions.filter(p=>!p.hidden).forEach(p=>state.editor.selected.delete(p.key));
      levelKeys(g,level).forEach(key=>state.editor.selected.add(key));
      if(g.name==='Account Intelligence')state.editor.tabOverrides.clear();
      draw('[data-st="role-module"][data-group="'+g.name+'"][data-value="'+level+'"]');return true;
    }
    if(action==='role-tab-visibility'){
      if(!state.editor||!accountTabs.includes(button.dataset.tab)||moduleMode(groupFor('Account Intelligence'),state.editor.selected)==='none')return true;
      button.dataset.value==='hidden'?state.editor.tabOverrides.add(button.dataset.tab):state.editor.tabOverrides.delete(button.dataset.tab);
      draw('[data-st="role-tab-visibility"][data-tab="'+button.dataset.tab+'"][data-value="'+button.dataset.value+'"]');return true;
    }
    if(action==='clone-role'||action==='create-role'||action==='edit-role'){
      const role=state.roles.find(r=>r.id===button.dataset.id);if(action==='edit-role'&&role?.kind!=='Custom'){toast('Default roles are locked. Clone this role to customize it.');return true;}
      state.editorQuery='';state.roleAdvanced=[];state.roleSubsections=[];let name=role?role.name+(action==='clone-role'?' copy':''):'';if(action==='clone-role'){let n=2;while(state.roles.some(r=>r.name.toLowerCase()===name.toLowerCase()))name=role.name+' copy '+n++;}
      const billingKeys=new Set(groupFor('Billing & Credits').permissions.map(p=>p.key));
      state.editor={id:action==='edit-role'?role.id:undefined,name,description:role?.description||'',selected:new Set((role?.permissions||[]).filter(key=>!billingKeys.has(key)&&(action!=='clone-role'||!legacyAccessKeys.includes(key)))),tabOverrides:new Set(role?.tabOverrides||[]),billingOmitted:action==='clone-role'&&(role?.permissions||[]).some(key=>billingKeys.has(key)),technicalOmitted:action==='clone-role'&&(role?.permissions||[]).some(key=>legacyAccessKeys.includes(key))};draw('[data-st-field="role-name"]');return true;
    }
    if(action==='save-role'){
      if(!state.editor)return true;const role=state.roles.find(r=>r.id===state.editor.id);if(role&&role.kind!=='Custom')return true;
      const name=state.editor.name.trim(),description=state.editor.description.trim();if(!name||!state.editor.selected.size){toast('Enter a role name and select at least one permission.');return true;}
      if(state.roles.some(r=>r.id!==role?.id&&r.name.toLowerCase()===name.toLowerCase())){toast('A role with this name already exists.');return true;}
      const target=role||{id:'role-'+Date.now(),key:name.toLowerCase().replace(/[^a-z0-9]+/g,'_'),kind:'Custom',status:'Active',tone:'indigo'};
      if(role)state.members.forEach(m=>{if(m.roles.includes(role.name)){m.roles=m.roles.map(n=>n===role.name?name:n);recordMemberActivity('Role updated',m,role.name+' → '+name);}});else state.roles.push(target);
      Object.assign(target,{name,description,permissions:[...state.editor.selected],tabOverrides:[...state.editor.tabOverrides]});state.editor=null;state.roleOpen=target.id;state.roleTab='permissions';state.permissionQuery='';persistRoles();draw();toast('Role saved.');return true;
    }
    if(action==='role-add-users'){const role=state.roles.find(r=>r.id===button.dataset.id);if(!role||role.id==='owner')return true;state.modal={type:'role-users',id:role.id};draw();return true;}
    if(action==='role-save-users'){const role=state.roles.find(r=>r.id===state.modal?.id);if(!role||role.id==='owner')return true;const selected=[...document.querySelectorAll('[data-role-user]:checked')].map(el=>el.dataset.roleUser);if(!selected.length){teamError('Select at least one user.');return true;}state.members.filter(m=>selected.includes(m.id)&&m.status!=='Deactivated'&&!m.roles.includes(role.name)).forEach(m=>{m.roles.push(role.name);recordMemberActivity('Role added',m,role.name);});persistTeam();state.modal=null;draw();toast('Users added to role.');return true;}
    return false;
  }
  document.addEventListener('change',e=>{if(e.target.dataset.rolePermission&&state.editor&&isAdmin()){e.target.checked?state.editor.selected.add(e.target.dataset.rolePermission):state.editor.selected.delete(e.target.dataset.rolePermission);draw('[data-role-permission="'+e.target.dataset.rolePermission+'"]');}if(e.target.dataset.roleUser){e.target.nextElementSibling.toggleAttribute('data-checked',e.target.checked);}});
  function teamActivity(){
    return header('Team members','Invite people, assign roles and manage workspace access.')+teamTabs()+
      (state.memberActivity.length?'<div class="st-table-wrap"><table class="grid st-table st-activity-table" data-column-reorder="off"><thead><tr>'+['Changed by','Activity','Member','When'].map(tableHeading).join('')+'</tr></thead><tbody>'+state.memberActivity.map(item=>'<tr><td>'+E(item.actor)+'</td><td><strong>'+E(item.action)+'</strong>'+(item.detail?'<small>'+E(item.detail)+'</small>':'')+'</td><td><strong>'+E(item.name)+'</strong><small>'+E(item.email)+'</small></td><td><time datetime="'+E(item.at)+'">'+E(new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:(window.SproutsProfile?.get().timezone||'Asia/Kolkata')}).format(new Date(item.at)))+'</time></td></tr>').join('')+'</tbody></table></div>':'<div class="st-empty st-activity-empty"><div class="st-activity-art" aria-hidden="true"><img src="assets/settings-activity-empty-v1.png" alt="" width="144" height="144"></div><strong>No activity yet</strong><span>Invitations, role changes and deactivations will appear here.</span></div>');
  }
  const memberRoleOptions=()=>state.roles.filter(r=>r.id!=='owner').map(r=>({value:r.id,label:r.name,leading:'',meta:''}));
  function roleIdFor(member){return state.roles.find(r=>member.roles.includes(r.name))?.id||'user';}
  function roleField(value){return '<div class="st-form-field"><span>Role</span>'+choiceField('role','member-role',value,'Role')+'</div>';}
  function invitePreview(value){
    const raw=value.split(/[,;\n]/).map(x=>x.trim().toLowerCase()).filter(Boolean),emails=[...new Set(raw)];
    const invalid=emails.filter(x=>!/^\S+@[^\s@]+\.[^\s@]+$/.test(x));
    const existing=emails.filter(x=>state.members.some(m=>m.email.toLowerCase()===x));
    return {emails,invalid,existing,external:emails.filter(x=>!invalid.includes(x)&&x.split('@')[1]!=='sprouts.ai'),fresh:emails.filter(x=>!invalid.includes(x)&&!existing.includes(x)),duplicates:raw.length-emails.length};
  }
  function inviteWarnings(value){
    const p=invitePreview(value);return (p.external.length?'<p class="st-team-warning" role="status">Outside sprouts.ai: '+E(p.external.join(', '))+'. You can still invite these people.</p>':'')+
      (p.existing.length?'<p class="st-team-note">Already in this workspace; will be skipped: '+E(p.existing.join(', '))+'. Use Assign role to change their access.</p>':'')+
      (p.duplicates?'<p class="st-team-note">Duplicate addresses will receive one invite.</p>':'');
  }
  function inviteValue(){return [...(state.modal?.emails||[]),document.querySelector('[data-st-field="invite-draft"]')?.value||''].join(',');}
  function syncInviteChips(commit=false){
    const input=document.querySelector('[data-st-field="invite-draft"]');if(!input||state.modal?.type!=='invite')return;
    const parts=input.value.split(/[,;\n]/),tail=commit?'':parts.pop();
    state.modal.emails=[...new Set([...(state.modal.emails||[]),...parts.map(x=>x.trim().toLowerCase()).filter(Boolean)])];
    input.value=tail;
    document.getElementById('stInviteChips').innerHTML=state.modal.emails.map((email,index)=>'<span class="fchip st-email-chip"'+(invitePreview(email).invalid.length?' data-invalid="true"':'')+'><span>'+E(email)+'</span><button type="button" class="x" data-st="remove-invite-email" data-index="'+index+'" aria-label="Remove '+E(email)+'">'+I('x')+'</button></span>').join('');
    document.querySelector('[data-st-field="invite-emails"]').value=inviteValue();
    document.getElementById('stInviteWarnings').innerHTML=inviteWarnings(inviteValue());
    document.querySelector('.st-modal .st-error')?.remove();
  }
  document.addEventListener('input',e=>{if(e.target.dataset.stField==='invite-draft'&&!e.isComposing)syncInviteChips();});
  document.addEventListener('focusout',e=>{if(e.target.dataset.stField==='invite-draft'&&e.target.value.trim()&&!e.relatedTarget?.closest('[data-st="remove-invite-email"]'))syncInviteChips(true);});
  document.addEventListener('keydown',e=>{
    if(e.target.dataset.stField!=='invite-draft'||e.isComposing)return;
    if(['Enter',',',';'].includes(e.key)){e.preventDefault();syncInviteChips(true);}
    if(e.key==='Backspace'&&!e.target.value&&state.modal?.type==='invite'&&state.modal.emails?.length){
      e.preventDefault();
      state.modal.emails.pop();
      syncInviteChips();
    }
  });
  function memberRoleWarning(member,roleId){
    const role=state.roles.find(r=>r.id===roleId);if(!role||member.roles.length===1&&member.roles[0]===role.name)return '';
    return '<p class="st-team-warning" role="status">Changing '+E(member.name)+' from '+E(member.roles.join(', '))+' to '+E(role.name)+' will replace their current access. Review the role before saving.</p>';
  }
  function teamModal(){
    const type=state.modal?.type,member=state.members.find(m=>m.id===state.modal?.id);
    if(type==='assign')return dialogFrame('Assign roles','<p class="st-feedback">'+E(member.name)+' · '+E(member.email)+'</p><div class="st-role-checks">'+state.roles.filter(role=>role.id!=='owner').map(role=>'<label class="st-role-check"><input type="checkbox" data-st-assign-role="'+E(role.id)+'" '+(member.roles.includes(role.name)?'checked':'')+'><span class="us-checkbox" aria-hidden="true" '+(member.roles.includes(role.name)?'data-checked':'')+'>'+I('check')+'</span><span><strong>'+E(role.name)+'</strong><small>'+E(role.kind)+' role</small></span></label>').join('')+'</div><div id="stRoleWarning" aria-live="polite"></div>','<button class="btn primary sm" data-st="save-assignment">Save changes</button>');
    if(type==='invite')return dialogFrame('Invite team members','<div class="st-form-field"><label for="stInviteDraft">Email addresses</label><div class="st-email-input"><span id="stInviteChips"></span><input id="stInviteDraft" data-st-field="invite-draft" placeholder="Enter email addresses" aria-describedby="stInviteHint" autocomplete="off" autocapitalize="none" spellcheck="false"><input type="hidden" data-st-field="invite-emails"></div><small id="stInviteHint">Separate email addresses with commas or press Enter.</small></div><div id="stInviteWarnings" aria-live="polite"></div>'+roleField('user'),'<button class="btn primary sm" data-st="send-invites">Send invite</button>');
    if(type==='edit-member'||type==='assign')return dialogFrame(type==='assign'?'Assign role':'Edit user',
      '<p class="st-feedback">'+E(member.email)+'</p>'+
      (type==='edit-member'?'<label>Name<input data-st-field="member-name" maxlength="100" value="'+E(member.name)+'"></label>':'')+
      roleField(roleIdFor(member))+'<div id="stRoleWarning" aria-live="polite"></div>'+
      (type==='edit-member'?'<div class="st-form-field"><span>Time zone</span>'+choiceField('timezone','timezone',member.timezone||'Asia/Kolkata','Time zone')+'</div><label>Language<span class="st-language-select"><select data-st-field="language"><option value="en">EN</option></select>'+I('chevD')+'</span></label>':''),

      '<button class="btn primary sm" data-st="'+(type==='assign'?'save-assignment':'save-member')+'">Save changes</button>');
    return '';
  }
  function teamError(message){document.querySelector('.st-modal .st-error')?.remove();document.querySelector('.st-modal-body')?.insertAdjacentHTML('beforeend','<p class="st-error" role="alert">'+E(message)+'</p>');}
  document.addEventListener('change',e=>{
    if(!e.target.matches?.('.st-role-check input[data-st-assign-role]'))return;
    e.target.nextElementSibling.toggleAttribute('data-checked',e.target.checked);
    const member=state.members.find(m=>m.id===state.modal?.id),roles=[...document.querySelectorAll('[data-st-assign-role]:checked')].map(el=>state.roles.find(r=>r.id===el.dataset.stAssignRole)?.name).filter(Boolean);
    document.getElementById('stRoleWarning').innerHTML=roles.slice().sort().join('|')!==member.roles.slice().sort().join('|')?'<p class="st-team-warning">Saving will change this member’s workspace access.</p>':'';
    document.querySelector('.st-modal .st-error')?.remove();
  });
  function lastActiveAdmin(member){return member.status==='Active'&&member.roles.includes('Admin')&&state.members.filter(m=>m.status==='Active'&&m.roles.includes('Admin')).length===1;}
  function teamAction(action,button){
    if(action==='save-assignment'&&document.querySelector('[data-st-assign-role]')){
      if(!isAdmin()){toast('Only admins can manage members.');return true;}
      const member=state.members.find(m=>m.id===state.modal.id),roles=[...document.querySelectorAll('[data-st-assign-role]:checked')].map(el=>state.roles.find(r=>r.id===el.dataset.stAssignRole)?.name).filter(Boolean);
      if(!roles.length){teamError('Select at least one role.');return true;}
      if(lastActiveAdmin(member)&&!roles.includes('Admin')){teamError('Keep at least one active Admin in the workspace.');return true;}
      if(member.roles.slice().sort().join('|')!==roles.slice().sort().join('|')){const previous=member.roles.join(', ');member.roles=roles;member.last='Updated just now';recordMemberActivity('Role changed',member,previous+' → '+roles.join(', '));persistTeam();}
      state.modal=null;draw();toast('Roles updated.');return true;
    }
    if(action==='remove-invite-email'){state.modal.emails.splice(Number(button.dataset.index),1);syncInviteChips();document.querySelector('[data-st-field="invite-draft"]')?.focus();return true;}
    if(action==='team-view'){state.teamView=button.dataset.value;draw();return true;}
    const mutations=['invite','member-actions','edit-member','assign-member','confirm-member-status','save-member','save-assignment','send-invites','save-member-status'];
    if(mutations.includes(action)&&!isAdmin()){toast('Only admins can manage members.');return true;}
    if(action==='invite'){state.modal={type:'invite'};draw();return true;}
    if(action==='save-member'||action==='save-assignment'){
      const member=state.members.find(m=>m.id===state.modal.id),role=state.roles.find(r=>r.id===document.querySelector('[data-st-field="member-role"]').value);
      const name=action==='save-member'?document.querySelector('[data-st-field="member-name"]').value.trim():member.name;
      if(!name){teamError('Enter a name.');return true;}if(!role){teamError('Choose a role.');return true;}
      if(role.name!=='Admin'&&lastActiveAdmin(member)){teamError('Keep at least one active Admin in the workspace.');return true;}
      const previous=member.roles.join(', '),actor=state.members.find(m=>m.id==='m1')?.name||'Admin',previousName=member.name;
      member.name=name;
      if(action==='save-member'){member.timezone=document.querySelector('[data-st-field="timezone"]').value;member.language=document.querySelector('[data-st-field="language"]').value;}
      if(member.roles.length!==1||previous!==role.name){member.roles=[role.name];recordMemberActivity('Role changed',member,previous+' → '+role.name,actor);}
      if(name!==previousName)recordMemberActivity('Name updated',member,previousName+' → '+name,actor);
      if(name!==previousName||previous!==role.name)member.last='Updated just now';
      persistTeam();state.modal=null;draw();toast('Member updated.');return true;
    }
    if(action==='save-member-status'){
      const member=state.members.find(m=>m.id===state.modal.id);if(lastActiveAdmin(member)){teamError('Keep at least one active Admin in the workspace.');return true;}
      const active=member.status==='Deactivated';if(!active)member.previousStatus=member.status;
      member.status=active?(member.previousStatus==='Invited'?'Invited':'Active'):'Deactivated';member.last=active?'Reactivated just now':'Deactivated just now';
      recordMemberActivity(active?'Reactivated':'Deactivated',member);persistTeam();state.modal=null;draw();return true;
    }
    if(action==='send-invites'){
      const p=invitePreview(document.querySelector('[data-st-field="invite-emails"]').value),role=state.roles.find(r=>r.id===document.querySelector('[data-st-field="member-role"]').value);
      if(!p.emails.length){teamError('Enter at least one email address.');return true;}
      if(p.invalid.length){teamError('Correct these email addresses: '+p.invalid.join(', '));return true;}
      if(!role){teamError('Choose a role.');return true;}
      if(!p.fresh.length){teamError('These members are already in the workspace. Enter a new email address.');return true;}
      p.fresh.forEach((email,i)=>{const member={id:'invite-'+Date.now()+'-'+i,name:email.split('@')[0],email,roles:[role.name],status:'Invited',last:'Invited just now'};state.members.push(member);recordMemberActivity('Invited',member,'Role: '+role.name);});
      persistTeam();window.SproutsGetStarted?.complete('team',{detail:`${p.fresh.length} invitation${p.fresh.length===1?'':'s'} sent; acceptance may still be pending.`});state.modal=null;state.teamView='members';state.memberFilter='Invited';state.memberQuery='';draw();toast(p.fresh.length+' invitation'+(p.fresh.length===1?'':'s')+' added.');return true;
    }
    return false;
  }

  const navGroups=[
    ['Workspace',[['account','Account & security','user'],['setup','Workspace setup','target'],['members','Team members','users'],['roles','Roles & permissions','settings'],['notifications','Notifications','bell']]],
    ['Data',[['fields','Custom fields','text'],['competitors','Competitors','target'],['exclusions','Exclusion list','x'],['enrichment','Enrichment','sparkle']]],
    ['Connections',[['mailboxes','Mailboxes & domains','mail'],['linkedin','LinkedIn seats','users'],['meetings','Meeting links','link']]],
    ['Developer',[['api','API keys','code']]],
    ['Plan',[['billing','Billing & credits','dollar']]]
  ];
  function badge(text,tone='neutral'){return `<span class="st-badge ${tone}">${E(text)}</span>`}
  function switchControl(on,label,attrs=''){on=state.switches[label]??on;const action=attrs.includes('data-st=')?'':`data-st="generic-switch"`;return `<button type="button" class="st-switch ${on?'on':''}" role="switch" aria-checked="${on}" aria-label="${E(label)}" ${action} ${attrs}><span></span></button>`}
  function header(title,copy,actions=''){return `<header class="st-panel-head"><div><span class="st-eyebrow">Workspace settings</span><h1>${E(title)}</h1><p>${E(copy)}</p></div><div class="st-head-actions">${actions}</div></header>`}
  function memberAvatar(member,label=member.name){return member.avatar?`<img class="st-member-avatar" src="${E(member.avatar)}" alt="${E(label)}">`:`<span class="st-member-avatar st-member-initials" aria-label="${E(label)}">${E(member.initials||member.name.split(/\s+/).map(x=>x[0]).join('').slice(0,2))}</span>`}
  function roleIcon(role){const illustrations={owner:'owner','billing-admin':'billing-admin',admin:'admin',user:'user'};if(illustrations[role.id])return `<img class="st-role-illustration" src="assets/settings/role-illustrations/${illustrations[role.id]}-person-v6.png" alt="" aria-hidden="true">`;const icons={billing:'dollar',abm:'target'};return I(icons[role.id]||'roleShield')}
  function brandMark(name,nested=false){const paths={email:'settings/providers/gmail.png',slack:'settings/providers/slack-mark.png',teams:'settings/providers/teams.png',salesforce:'ecosystem/salesforce.png',google:'settings/providers/google.png',microsoft:'ecosystem/microsoft.png',leadmagic:'settings/providers/leadmagic.svg',forager:'settings/providers/forager.png',wiza:'settings/providers/wiza.png',contactout:'settings/providers/contactout-official.png',prospeo:'settings/providers/prospeo.png',lusha:'settings/providers/lusha.png',sprouts:'sprouts-logo.png'};return '<span class="co-ava has-img st-brand st-brand-'+E(name)+'">'+(nested?'<span class="st-brand-inner">':'')+'<img src="assets/'+paths[name]+'" alt="'+E(name)+'">'+(nested?'</span>':'')+'</span>'}
  function navigationItem(label, leadingIcon, chevron, selected, attrs){
    return `<button type="button" class="${selected?'on':''}" ${attrs}><span class="st-nav-icon">${leadingIcon}</span><b>${E(label)}</b>${chevron}</button>`;
  }
  function sidebar(){return `<aside class="st-sidebar"><label class="st-search">${I('search')}<input data-st-input="nav-search" placeholder="Search settings" aria-label="Search settings"></label><nav aria-label="Settings sections">${visibleNavGroups().map(([label,items])=>`<section><span>${label}</span>${items.map(([id,name,icon])=>navigationItem(name,I(icon),I('chevR','ic xs'),state.section===id,`data-st="section" data-value="${id}"`)).join('')}</section>`).join('')}</nav></aside>`}
  const competitorStore='sprouts-global-competitors-v1';
  const competitorOverrideStore='sprouts-global-competitor-defaults-v1';
  const competitorDefaults=[{name:'ZoomInfo',website:'zoominfo.com'},{name:'6sense',website:'6sense.com'},{name:'Clay',website:'clay.com'},{name:'Apollo',website:'apollo.io'},{name:'Demandbase',website:'demandbase.com'},{name:'Cognism',website:'cognism.com'}];
  function competitorOverrides(){try{const value=JSON.parse(localStorage.getItem(competitorOverrideStore)||'{}');return value&&typeof value==='object'&&!Array.isArray(value)?value:{}}catch{return {}}}
  function competitorDomain(value){
    const raw=String(value||'').trim();if(!raw)return '';
    try{const url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw);const domain=url.hostname.toLowerCase().replace(/^www\./,'');return !url.username&&!url.password&&!url.port&&/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain)?domain:''}catch{return ''}
  }
  function addedCompetitors(){
    try{
      const saved=JSON.parse(localStorage.getItem(competitorStore)||localStorage.getItem('sprouts-pai-competitors')||'[]');
      return Array.isArray(saved)?saved.filter(item=>item&&typeof item.name==='string'&&item.name.trim()).map(item=>({name:item.name.trim(),website:typeof item.website==='string'?item.website:''})):[];
    }catch{return []}
  }
  function workspaceCompetitors(){
    const overrides=competitorOverrides();
    return [...competitorDefaults.flatMap((base,index)=>{const change=overrides[base.name]||{};return change.deleted?[]:[{name:change.name||base.name,website:competitorDomain(change.website||base.website),source:'Included',kind:'default',index}]}),...addedCompetitors().map((item,index)=>({...item,website:competitorDomain(item.website),source:'Added by your team',kind:'custom',index}))];
  }
  function competitorAt(kind,index){
    if(kind==='default'){const base=competitorDefaults[index],change=base&&competitorOverrides()[base.name];return base&&!change?.deleted?{...base,...change}:null}
    return kind==='custom'?addedCompetitors()[index]||null:null;
  }
  function competitorLogo(item){
    const domain=competitorDomain(item.website),initials=(item.name.trim().split(/\s+/).map(word=>word[0]).join('').slice(0,2).toUpperCase()||'C');
    const known={'zoominfo.com':'assets/connectors/zoominfo.png','clay.com':'assets/connectors/clay.png','apollo.io':'assets/connectors/apollo.svg'};
    const onerror=known[domain]?"if(!this.dataset.fallback){this.dataset.fallback='1';this.src='"+known[domain]+"'}else{this.remove()}":'this.remove()';
    return '<span class="co-ava has-img st-brand st-competitor-logo"><span class="st-brand-inner"><span class="st-competitor-fallback" aria-hidden="true">'+E(initials)+'</span>'+(domain?'<img src="https://'+E(domain)+'/favicon.ico" alt="" width="24" height="24" loading="lazy" referrerpolicy="no-referrer" onerror="'+E(onerror)+'">':'')+'</span></span>';
  }
  document.addEventListener('input',e=>{
    if(e.target.dataset?.stField!=='competitor-name'||!['competitor-add','competitor-edit'].includes(state.modal?.type))return;
    const fallback=document.querySelector('.st-overlay .st-competitor-logo .st-competitor-fallback');
    if(fallback)fallback.textContent=e.target.value.trim().split(/\s+/).map(word=>word[0]).join('').slice(0,2).toUpperCase()||'C';
  });
  function competitors(){
    const all=workspaceCompetitors(),query=state.competitorQuery.trim().toLowerCase(),rows=all.filter(item=>`${item.name} ${item.website}`.toLowerCase().includes(query));
    return header('Competitors','Manage the competitor list shared across account intelligence.')+
      `<section class="st-group st-competitor-group"><div class="st-group-title"><span>${I('target')}</span><div><h2>Workspace competitors</h2><p>New competitors appear in every account’s Competition view. Account-specific analysis remains separate.</p></div>${badge(`${all.length} companies`,'indigo')}</div>`+
      `<div class="st-toolbar st-competitor-toolbar"><label class="st-search grow">${I('search')}<input data-st-input="competitor-search" value="${E(state.competitorQuery)}" placeholder="Search competitors" aria-label="Search competitors"></label>${isAdmin()?`<button class="btn primary sm" type="button" data-st="add-competitor">${I('plus','ic xs')} Add competitor</button>`:''}</div>`+
      `<p class="st-feedback" id="stCompetitorStatus" role="status" ${isAdmin()?'hidden':''}>${isAdmin()?'':'Only workspace admins can change this list.'}</p>`+
      `<div class="st-table-wrap"><table class="grid st-table st-competitor-table" data-column-reorder="off"><thead><tr>${['Competitor','Domain','Source','Analysis',...(isAdmin()?['Actions']:[])].map(tableHeading).join('')}</tr></thead><tbody>${rows.length?rows.map(item=>`<tr><td><span class="st-person">${competitorLogo(item)}<span><strong>${E(item.name)}</strong></span></span></td><td><span class="st-competitor-domain">${item.website?E(item.website):'—'}</span></td><td>${badge(item.source,item.source==='Included'?'neutral':'cyan')}</td><td>${badge('Per account','indigo')}</td>${isAdmin()?`<td><span class="st-competitor-actions"><button type="button" class="st-icon-btn" data-st="edit-competitor" data-kind="${item.kind}" data-index="${item.index}" aria-label="Edit ${E(item.name)}" title="Edit competitor">${I('edit')}</button><button type="button" class="st-icon-btn st-competitor-delete" data-st="delete-competitor" data-kind="${item.kind}" data-index="${item.index}" aria-label="Delete ${E(item.name)}" title="Delete competitor">${I('trash')}</button></span></td>`:''}</tr>`).join(''):`<tr><td colspan="${isAdmin()?5:4}"><div class="st-empty">${I('search')}<strong>No competitors found</strong><span>${query?'Try a different name or domain.':'Add a competitor to start tracking alternatives.'}</span></div></td></tr>`}</tbody></table></div></section>`;
  }
  function account(){const dharam=state.members.find(m=>m.id==='m1'),a=accountDetails;if(!isAdmin())return header('Account & security','Your profile and workspace access.')+'<div class="st-summary-card">'+memberAvatar(dharam)+'<div><strong>'+E(dharam.name)+'</strong><span>'+E(dharam.email)+'</span></div>'+badge('Member','cyan')+'</div>'+group('Workspace & security','roleShield','<p class="st-feedback">Managed by admins. Plan, billing and workspace security are managed by your administrators.</p>');return `${header('Account & security','Manage your identity, workspace defaults and security controls.')}<div class="st-summary-card">${memberAvatar(dharam)}<div><strong>${E(dharam.name)}</strong><span>${E(dharam.email)}</span></div>${badge('Admin','indigo')}<button class="btn ghost sm" data-st="edit-profile" aria-label="Edit profile">${I('edit','ic xs')} Edit</button></div><section class="st-group st-group-account"><div class="st-group-title"><span>${I('user')}</span><div><h2>Account details</h2><p>Your sign-in identity and workspace defaults.</p></div><button class="btn ghost sm" data-st="edit-account" aria-label="Edit account">${I('edit','ic xs')} Edit</button></div><dl class="st-detail-list">${[['Workspace',a.workspace],['Domain','sprouts.ai'],['Primary email',dharam.email],['Owner',a.ownerName+' · '+a.ownerEmail],['Phone number',a.phone?(a.phone.startsWith('+')?a.phone:flag(countryFor(a.phoneCountry).id)+' +'+countryFor(a.phoneCountry).code+' '+a.phone):'—']].map(([label,value])=>`<div><dt>${E(label)}</dt><dd>${label==='Domain'?domainIdentity(value):E(value)}</dd></div>`).join('')}</dl></section><section class="st-group"><div class="st-group-title"><span>${I('dollar')}</span><div><h2>Billing address</h2><p>Address used for workspace billing.</p></div><button class="btn ghost sm" data-st="edit-billing-address" aria-label="Edit billing address">${I('edit','ic xs')} Edit</button></div><dl class="st-detail-list">${billingFields.map(([key,label])=>`<div><dt>${E(label)}</dt><dd>${E(a.billing[key]||'—')}</dd></div>`).join('')}<div><dt>Billing currency</dt><dd>—</dd></div></dl></section><section class="st-group st-group-security"><div class="st-group-title"><span>${I('settings')}</span><div><h2>Security</h2><p>Controls that protect access to this workspace.</p></div></div><div class="st-setting-row"><div><strong>Single sign-on</strong><span>Require approved identity providers for your team.</span></div>${badge('Not configured','amber')}<button class="btn ghost sm" disabled title="SSO configuration is not connected in this prototype">Configure</button></div></section>`;}
  const accountFilled=account;
  account=function(){
    const markup=accountFilled(),profile=window.SproutsProfile?.get();
    if(!profile)return markup;
    const fragment=document.createElement('div');fragment.innerHTML=markup;
    const preview=window.SproutsProfile?.previewState?.(),actions=fragment.querySelector('.st-panel-head .st-head-actions');
    if(preview&&actions)actions.innerHTML='<div class="st-profile-state-switch"><span>Profile preview</span><div class="seg st-segments" role="group" aria-label="Profile preview state">'+[['empty','Empty'],['filled','Filled']].map(([value,label])=>'<button type="button" data-st="profile-preview-state" data-value="'+value+'" class="'+(preview===value?'on':'')+'" aria-pressed="'+(preview===value)+'">'+label+'</button>').join('')+'</div></div>';
    if(profile.complete)return fragment.innerHTML;
    const summary=fragment.querySelector('.st-summary-card');if(!summary)return markup;
    const phone=[...fragment.querySelectorAll('.st-detail-list>div')].find(row=>row.querySelector('dt')?.textContent==='Phone number')?.querySelector('dd');
    if(phone&&phone.textContent.trim()==='—'){phone.textContent='Not added';phone.classList.add('st-empty-value');}
    const template=document.createElement('template');template.innerHTML=window.SproutsProfile.completionCardMarkup();
    summary.replaceWith(template.content.firstElementChild);return fragment.innerHTML;
  };
  function memberRows(){const q=state.memberQuery.toLowerCase();return state.members.filter(m=>(state.memberFilter==='All'||m.status===state.memberFilter)&&(`${m.name} ${m.email} ${m.roles.join(' ')}`.toLowerCase().includes(q)));}
  function members(){if(state.teamView==='activity')return teamActivity();const counts=Object.fromEntries(['Active','Invited','Deactivated'].map(x=>[x,state.members.filter(m=>m.status===x).length]));const rows=memberRows();return `${header('Team members','Invite people, assign roles and manage workspace access.',`<button class="btn primary sm" data-st="invite">${I('plus','ic xs')} Invite members</button>`)}${teamTabs()}<div class="st-toolbar"><div class="seg st-segments">${['All','Active','Invited','Deactivated'].map(x=>`<button data-st="member-filter" data-value="${x}" aria-pressed="${state.memberFilter===x}" class="${state.memberFilter===x?'on':''}">${x}<span class="n">${x==='All'?state.members.length:counts[x]}</span></button>`).join('')}</div><label class="st-search grow">${I('search')}<input data-st-input="member-search" value="${E(state.memberQuery)}" placeholder="Search members" aria-label="Search members"></label></div><div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>${['Member','Roles','Status','Last activity','Actions'].map(tableHeading).join('')}</tr></thead><tbody>${rows.length?rows.map(m=>`<tr><td><span class="st-person">${memberAvatar(m)}<span><strong>${E(m.name)}</strong><small class="st-email">${E(m.email)}</small></span></span></td><td><span class="st-role-stack">${m.roles.map((r,i)=>badge(r,i?'violet':r==='Admin'?'indigo':r==='Billing admin'?'amber':'cyan')).join('')}</span></td><td>${badge(m.status,m.status==='Active'?'green':m.status==='Invited'?'amber':'neutral')}</td><td>${E(m.last)}</td><td><button class="st-icon-btn" aria-haspopup="menu" data-st="member-actions" data-id="${m.id}" aria-label="Actions for ${E(m.name)}">${I('more')}</button></td></tr>`).join(''):`<tr><td colspan="5"><div class="st-empty">${I('search')}<strong>No members found</strong><span>Try a different search or status.</span></div></td></tr>`}</tbody></table></div>`}
  function filteredPermissionGroups(role){const q=state.permissionQuery.toLowerCase();return permissionGroups.map(g=>({...g,permissions:g.permissions.filter(p=>role.permissions.includes(p.key)&&`${g.name} ${p.label} ${p.key}`.toLowerCase().includes(q))})).filter(g=>g.permissions.length)}
  function roles(){const q=state.roleQuery.toLowerCase(),roles=state.roles.filter(r=>`${r.name} ${r.key} ${r.description} ${permissionGroups.filter(g=>moduleMode(g,new Set(r.permissions),r.tabOverrides||[])!=='none').map(g=>g.name+' '+g.permissions.filter(p=>!p.hidden).map(permissionLabel).join(' ')).join(' ')}`.toLowerCase().includes(q));return `${header('Roles & permissions','Control access with system roles and purpose-built custom roles.',`<button class="btn primary sm" data-st="create-role">${I('plus','ic xs')} Create role</button>`)}<label class="st-search st-role-search">${I('search')}<input data-st-input="role-search" value="${E(state.roleQuery)}" placeholder="Search roles or access" aria-label="Search roles or access"></label><div class="st-role-list">${roles.map(r=>`<article class="st-role-card ${state.roleOpen===r.id?'open':''}"><button class="st-role-row" data-st="toggle-role" data-id="${r.id}" aria-expanded="${state.roleOpen===r.id}"><span class="st-role-icon ${r.tone}">${roleIcon(r)}</span><span><strong>${E(r.name)}</strong><small>${E(r.description)}</small></span><span class="st-role-meta"><b>${roleGroupCount(r)} groups</b>${badge(r.kind,r.kind==='Custom'?'violet':'neutral')}${badge(r.status,'green')}${I(state.roleOpen===r.id?'chevU':'chevD','ic xs')}</span></button>${state.roleOpen===r.id?roleDetails(r):''}</article>`).join('')||`<div class="st-empty">${I('search')}<strong>No roles found</strong><span>Try another search.</span></div>`}</div>`}
  function roleDetails(role){return compactRoleDetails(role);}
  function notifications(){return notificationSettings();}
  const exclusionReasons=['Existing customer','Competitor','Do not contact','Free email provider','Outside target market','Other'];
  state.exclusionEntity='accounts';
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-exclusions-v1')||'null');if(Array.isArray(saved))state.exclusions=saved;}catch{}
  function exclusionEntity(row){return row.entity||(row.type==='Keyword'?'contacts':'accounts');}
  // Refresh only untouched demo records; user-created and edited exclusions stay intact.
  const exclusionDemoCompanies={e1:['salesforce.com','Salesforce'],e2:['gmail.com','Gmail'],e3:['google.com','Google'],e4:['microsoft.com','Microsoft']};
  state.exclusions=state.exclusions.map(row=>{const original=exclusions.find(seed=>seed.id===row.id),company=exclusionDemoCompanies[row.id];return company&&original&&Object.keys(row).length===Object.keys(original).length&&Object.keys(original).every(key=>row[key]===original[key])?{...row,entity:'accounts',type:'Domain',value:company[0],name:company[1]}:row;});
  function exclusionLogo(row){
    const domain=String(row.value||'').toLowerCase().replace(/^www\./,''),logos={'salesforce.com':'ecosystem/salesforce.png','gmail.com':'settings/providers/gmail.png','google.com':'settings/providers/google.png','microsoft.com':'ecosystem/microsoft.png','sprouts.ai':'sprouts-logo.png','getsprouts.ai':'sprouts-logo.png','trysprouts.ai':'sprouts-logo.png','track.sprouts.ai':'sprouts-logo.png','t.getsprouts.ai':'sprouts-logo.png'};
    const valid=/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(domain),src=logos[domain]?'assets/'+logos[domain]:valid?'https://'+domain+'/favicon.ico':'';
    return '<span class="co-ava has-img st-brand st-exclusion-logo"><span class="st-brand-inner">'+I('building')+(src?'<img src="'+E(src)+'" alt="" width="20" height="20" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span></span>';
  }
  function domainIdentity(value){return '<span class="st-domain-identity">'+exclusionLogo({value:String(value).split('/')[0]})+'<span>'+E(value)+'</span></span>';}
  function saveExclusions(){try{localStorage.setItem('sprouts-settings-exclusions-v1',JSON.stringify(state.exclusions));return true;}catch{toast('Changes are saved for this session only.');return false;}}
  function exclusionsView(){
    const entity=state.exclusionEntity,q=state.exclusionQuery.toLowerCase(),rows=state.exclusions.filter(e=>exclusionEntity(e)===entity&&[e.value,e.name,e.reason,e.owner].join(' ').toLowerCase().includes(q));
    return header('Exclusion list','Keep excluded accounts and contacts out of discovery and outreach.','<span class="st-exclusion-actions"><button class="btn ghost sm" data-st="exclusion-import">'+I('plus')+' Bulk import</button><button class="btn primary sm" data-st="add-exclusion">'+I('plus')+' Add '+(entity==='accounts'?'account':'contact')+'</button></span>')
      +'<div class="st-toolbar"><div class="seg st-segments">'+['accounts','contacts'].map(x=>'<button data-st="exclusion-tab" data-value="'+x+'" aria-pressed="'+(x===entity)+'" class="'+(x===entity?'on':'')+'">'+(x==='accounts'?'Accounts':'Contacts')+' ('+state.exclusions.filter(e=>exclusionEntity(e)===x).length+')</button>').join('')+'</div><label class="st-search grow">'+I('search')+'<input data-st-input="exclusion-search" value="'+E(state.exclusionQuery)+'" placeholder="Search exclusions" aria-label="Search exclusions"></label></div>'
      +'<div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+[entity==='accounts'?'Account / domain':'Email / LinkedIn','Reason','Added by','Date','Actions'].map(tableHeading).join('')+'</tr></thead><tbody>'+rows.map(e=>'<tr><td><span class="st-field-icon-label">'+(entity==='accounts'?exclusionLogo(e):I('user'))+'<span>'+E(entity==='accounts'&&e.name?e.name:e.value)+(e.name?'<small class="st-exclusion-meta">'+E(entity==='accounts'?e.value:e.name)+'</small>':'')+(!e.entity&&e.type!=='Domain'?'<small class="st-exclusion-meta">Existing '+(e.type==='Keyword'?'keyword':'account-name')+' rule</small>':'')+'</span></span></td><td>'+E(e.reason)+'</td><td>'+E(e.owner)+'</td><td>'+E(e.date)+'</td><td><button class="st-icon-btn" data-st="exclusion-actions" data-id="'+E(e.id)+'" aria-haspopup="menu" aria-label="Actions for '+E(e.value)+'">'+I('more')+'</button></td></tr>').join('')+'</tbody></table></div>'
      +(!rows.length?'<div class="st-empty">'+I('search')+'<strong>No exclusions found</strong><span>Add an exclusion or try another search.</span></div>':'')
      +(state.removedExclusion?'<p class="st-feedback" role="status">Exclusion removed. <button class="btn ghost sm" data-st="exclusion-undo">Undo</button></p>':'');
  }
  function exclusionReasonField(value=''){return '<div class="st-form-field"><span>Reason</span>'+choiceField('exclusion-reason','exclusion-reason',value,'Reason')+'</div>';}
  function exclusionModal(){
    const m=state.modal;if(!m)return '';
    const row=state.exclusions.find(e=>e.id===m.id),account=state.exclusionEntity==='accounts';
    if(m.type==='exclusion-menu'&&row)return actionMenu('Exclusion actions','<button data-st="exclusion-edit" data-id="'+E(row.id)+'">Edit</button><button data-st="exclusion-remove" data-id="'+E(row.id)+'">'+I('x')+'<span>Remove</span></button>');
    if(m.type==='exclusion-remove'&&row)return dialogFrame('Remove exclusion?','<p class="st-feedback">'+E(row.value)+' will no longer be excluded.</p>','<button class="btn primary sm" data-st="exclusion-confirm-remove" data-id="'+E(row.id)+'">Remove</button>');
    if(m.type==='exclusion-form')return dialogFrame(row?'Edit exclusion':'Add '+(account?'account':'contact'),
      '<p class="st-feedback">'+(account?'Exclude an account by its domain.':'Use an email address when available, or a LinkedIn profile URL.')+'</p><label>'+(account?'Domain':'Email or LinkedIn URL')+'<input data-st-field="exclusion-value" value="'+E(row&&(!row.entity&&row.type!=='Domain'?'':row.value)||'')+'" placeholder="'+(account?'company.com':'name@company.com')+'"></label>'
      +(account?'<label>Account name (optional)<input data-st-field="exclusion-name" value="'+E(row?.name||(!row?.entity&&row?.type==='Account'?row.value:''))+'"></label>':'')
      +exclusionReasonField(row?.reason||''),'<button class="btn primary sm" data-st="exclusion-save">'+(row?'Save changes':'Add exclusion')+'</button>');
    if(m.type==='exclusion-import')return dialogFrame('Import '+(account?'accounts':'contacts'),
      '<p class="st-feedback">'+(account?'One domain per line. Optionally include an account name in the second CSV column.':'One email or LinkedIn profile URL per line. Email is preferred.')+'</p><div class="st-csv-drop" data-exclusion-drop title="CSV only · up to 1 MB · 1,000 rows"><img class="st-csv-art" src="./assets/settings-csv-upload-v2.png" alt="" width="64" height="64"><strong>Drop CSV here</strong><button type="button" class="btn ghost sm" data-st="exclusion-browse" title="CSV only · up to 1 MB · 1,000 rows">Browse file</button><input type="file" accept=".csv,text/csv" data-exclusion-file hidden aria-label="Upload CSV"></div><div id="stCsvFile" class="st-csv-file" hidden role="status"></div><label>Or paste rows<textarea data-st-field="exclusion-bulk" rows="4" placeholder="'+(account?'company.com, Company name':'name@company.com')+'"></textarea></label>'+exclusionReasonField()+'<div id="stExclusionPreview" class="st-feedback" role="status"></div>','<button class="btn primary sm" data-st="exclusion-review">Review import</button>');
    return '';
  }
  function normalizeExclusion(value,entity){
    value=value.trim();
    if(entity==='accounts'){
      value=value.replace(/^https?:\/\//i,'').replace(/\/$/,'').toLowerCase();
      if(!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(value))return null;
    }else{
      if(/^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/.test(value))return value.toLowerCase();
      const match=value.match(/^(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/([a-z0-9_%.-]+)\/?(?:\?[^\s]*)?$/i);
      if(!match)return null;value='https://www.linkedin.com/in/'+match[1].toLowerCase();
    }return value;
  }
  function resetExclusionReview(){const button=document.querySelector('[data-st="exclusion-import-save"]');if(button){button.dataset.st='exclusion-review';button.textContent='Review import';}const preview=document.getElementById('stExclusionPreview');if(preview)preview.textContent='';}
  document.addEventListener('input',e=>{if(e.target.dataset?.stField==='exclusion-bulk')resetExclusionReview();});
  function exclusionCSV(text){
    const rows=[];let row=[],cell='',quoted=false;
    for(let i=0;i<text.length;i++){const ch=text[i];if(ch==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}else if(!quoted&&(ch===','||ch==='\t')){row.push(cell);cell='';}else if(!quoted&&(ch==='\n'||ch==='\r')){if(ch==='\r'&&text[i+1]==='\n')i++;row.push(cell);if(row.some(x=>x.trim()))rows.push(row);row=[];cell='';}else cell+=ch;}
    if(quoted)throw new Error('Close the quoted value in your CSV before importing.');
    row.push(cell);if(row.some(x=>x.trim()))rows.push(row);
    if(rows[0]&&/^(domain|email|email address|linkedin|linkedin url)$/i.test(rows[0][0].trim()))rows.shift();
    return rows;
  }
  function reviewExclusions(text,entity){
    const rows=exclusionCSV(text),seen=new Set(state.exclusions.filter(e=>exclusionEntity(e)===entity).map(e=>e.value.toLowerCase())),valid=[],invalid=[];let duplicates=0;
    if(rows.length>1000)throw new Error('Import up to 1,000 rows at a time.');
    rows.forEach((r,i)=>{const value=normalizeExclusion(r[0],entity);if(!value||r.length>(entity==='accounts'?2:1)){invalid.push(i+1);return;}if(seen.has(value)){duplicates++;return;}seen.add(value);valid.push({value,name:entity==='accounts'?(r[1]||'').trim():''});});
    return {valid,invalid,duplicates};
  }
  function exclusionAction(action,button){
    if(action==='exclusion-browse'){document.querySelector('[data-exclusion-file]')?.click();return true;}
    if(action==='exclusion-clear-file'){if(state.modal){state.modal.fileToken=null;const input=document.querySelector('[data-st-field="exclusion-bulk"]');if(input?.value===state.modal.fileText)input.value='';state.modal.fileText=null;}const file=document.querySelector('[data-exclusion-file]');if(file)file.value='';document.getElementById('stCsvFile').hidden=true;resetExclusionReview();return true;}
    if(!['exclusion-tab','add-exclusion','exclusion-actions','exclusion-edit','exclusion-save','exclusion-remove','exclusion-confirm-remove','exclusion-undo','exclusion-import','exclusion-review','exclusion-import-save'].includes(action))return false;
    if(!isAdmin())return true;
    const id=button.dataset.id,row=state.exclusions.find(e=>e.id===id),get=key=>document.querySelector('[data-st-field="'+key+'"]')?.value.trim()||'';
    if(action==='exclusion-tab'){state.exclusionEntity=button.dataset.value;draw();return true;}
    if(action==='exclusion-actions'){if(row)openActionMenu(button,{type:'exclusion-menu',id});return true;}
    if(action==='add-exclusion'||action==='exclusion-edit'){state.modal={type:'exclusion-form',id:row?.id};draw();return true;}
    if(action==='exclusion-import'){state.modal={type:'exclusion-import'};draw();return true;}
    if(action==='exclusion-remove'){if(row){state.modal={type:'exclusion-remove',id};draw();}return true;}
    if(action==='exclusion-confirm-remove'){if(row){state.removedExclusion=row;state.exclusions=state.exclusions.filter(e=>e.id!==id);saveExclusions();}state.modal=null;draw();return true;}
    if(action==='exclusion-undo'){if(state.removedExclusion){state.exclusions.push(state.removedExclusion);state.removedExclusion=null;saveExclusions();draw();}return true;}
    const reason=get('exclusion-reason'),entity=state.exclusionEntity;
    if(!reason){teamError('Choose a reason.');return true;}
    if(action==='exclusion-review'||action==='exclusion-import-save'){
      let result;try{result=reviewExclusions(get('exclusion-bulk'),entity);}catch(error){teamError(error.message);return true;}
      if(result.invalid.length){teamError('Check row'+(result.invalid.length>1?'s ':' ')+result.invalid.join(', ')+'. '+(entity==='accounts'?'Use a valid domain and optional account name.':'Use one valid email or LinkedIn profile URL per row.'));return true;}
      if(!result.valid.length){teamError(result.duplicates?'All rows are already excluded or duplicated.':'Add at least one row.');return true;}
      if(action==='exclusion-review'){document.querySelector('.st-modal .st-error')?.remove();document.getElementById('stExclusionPreview').textContent=result.valid.length+' ready to import · '+result.duplicates+' duplicates skipped';button.dataset.st='exclusion-import-save';button.textContent='Import '+result.valid.length;return true;}
      result.valid.forEach((item,i)=>state.exclusions.push({...item,id:'ex-'+Date.now()+'-'+i,entity,type:entity==='accounts'?'Domain':'Contact',reason,owner:state.members[0].name,date:new Date().toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'})}));
      saveExclusions();state.modal=null;draw();toast(result.valid.length+' exclusions imported.');return true;
    }
    const existing=state.exclusions.find(e=>e.id===state.modal?.id),value=normalizeExclusion(get('exclusion-value'),entity);
    if(!value){teamError(entity==='accounts'?'Enter a valid domain, such as company.com.':'Enter a valid email or LinkedIn profile URL.');return true;}
    if(state.exclusions.some(e=>e.id!==existing?.id&&exclusionEntity(e)===entity&&e.value.toLowerCase()===value)){teamError('This record is already excluded.');return true;}
    const updated={...existing,id:existing?.id||'ex-'+Date.now(),entity,type:entity==='accounts'?'Domain':'Contact',value,name:entity==='accounts'?get('exclusion-name'):'',reason,owner:existing?.owner||state.members[0].name,date:existing?.date||new Date().toLocaleDateString('en-US',{month:'short',day:'2-digit',year:'numeric'})};
    if(existing)state.exclusions[state.exclusions.indexOf(existing)]=updated;else state.exclusions.push(updated);
    saveExclusions();state.modal=null;draw();toast(existing?'Exclusion updated.':'Exclusion added.');return true;
  }
  function showExclusionFile(name,reading=false){
    const slot=document.getElementById('stCsvFile');if(!slot)return;
    slot.hidden=false;slot.innerHTML=I('list')+'<span><strong>'+E(name)+'</strong><small class="'+(reading?'':'st-csv-ready')+'">'+(reading?'Reading CSV…':I('check')+' Ready to review')+'</small></span><button type="button" class="st-icon-btn" data-st="exclusion-clear-file" aria-label="Remove CSV">'+I('x')+'</button>';
    slot.setAttribute('aria-busy',String(reading));
  }
  async function readExclusionFile(file){
    const modal=state.modal;if(!file||modal?.type!=='exclusion-import')return;
    if(!/\.csv$/i.test(file.name)){teamError('Choose a CSV file.');return;}
    if(file.size>1024*1024){teamError('Choose a CSV smaller than 1 MB.');return;}
    const token={};modal.fileToken=token;showExclusionFile(file.name,true);
    document.querySelector('.st-modal .st-error')?.remove();
    try{const text=await file.text();if(state.modal!==modal||modal.fileToken!==token)return;
      modal.fileText=text;document.querySelector('[data-st-field="exclusion-bulk"]').value=text;resetExclusionReview();showExclusionFile(file.name);
    }catch{if(state.modal!==modal||modal.fileToken!==token)return;document.getElementById('stCsvFile').hidden=true;teamError('Could not read this file. Try pasting the rows.');}
  }
  document.addEventListener('change',e=>{if(e.target.matches?.('[data-exclusion-file]'))readExclusionFile(e.target.files?.[0]);});
  document.addEventListener('dragover',e=>{const drop=e.target.closest?.('[data-exclusion-drop]');if(drop){e.preventDefault();drop.classList.add('is-dragging');}});
  document.addEventListener('dragleave',e=>{const drop=e.target.closest?.('[data-exclusion-drop]');if(drop&&!drop.contains(e.relatedTarget))drop.classList.remove('is-dragging');});
  document.addEventListener('drop',e=>{const drop=e.target.closest?.('[data-exclusion-drop]');if(!drop)return;e.preventDefault();drop.classList.remove('is-dragging');if(e.dataTransfer.files.length!==1){teamError('Choose one CSV at a time.');return;}readExclusionFile(e.dataTransfer.files[0]);});
  const defaultWaterfalls={email:[['forager','Forager',9],['wiza','Wiza',6],['leadmagic','Leadmagic',5],['prospeo','Prospeo',9],['contactout','ContactOut',10],['sprouts','Sprouts DB',10]],phone:[['forager','Forager',12],['lusha','Lusha',8],['contactout','ContactOut',10],['sprouts','Sprouts DB',10]]};
  const waterfalls=structuredClone(defaultWaterfalls);
  const enrichmentPrefs={auto:true,validators:{email:'',phone:''},disabled:{}};
  const providerCatalog=Object.fromEntries(['email','phone'].map(type=>[type,[...defaultWaterfalls[type],...defaultWaterfalls[type==='email'?'phone':'email'].filter(p=>!defaultWaterfalls[type].some(x=>x[0]===p[0])).map(p=>[p[0],p[1],null])]]));
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-enrichment-v1')||'null');if(saved){for(const type of ['email','phone'])if(Array.isArray(saved.waterfalls?.[type]))waterfalls[type]=saved.waterfalls[type].filter(p=>providerCatalog[type].some(c=>c[0]===p[0]));Object.assign(enrichmentPrefs,saved.preferences);}}catch{}
  function persistEnrichment(){try{localStorage.setItem('sprouts-settings-enrichment-v1',JSON.stringify({waterfalls,preferences:enrichmentPrefs}));}catch{toast('Changes are saved for this session only.');}}
  function enrichmentOptions(type){
    const channel=state.modal?.channel||'email',list=waterfalls[channel];
    if(type==='provider-position')return Array.from({length:list.length+1},(_,i)=>({value:String(i),label:i===0?'First':i===list.length?'Last':'Before '+list[i][1],meta:''}));
    const catalog=type==='provider-source'?providerCatalog[channel].filter(p=>!list.some(x=>x[0]===p[0])):providerCatalog[channel];
    return [...(type==='provider-validator'?[{value:'none',label:'Not configured',meta:''}]:[]),...catalog.map(p=>({value:p[0],label:p[1],meta:''}))];
  }
  function enrichment(){
    return header('Enrichment','Choose provider priority and how emails and phone numbers are validated.')
      +'<section class="st-group"><div class="st-setting-row"><div><strong>Auto-enrich qualified accounts</strong><span>Enrich an account when it qualifies.</span></div>'+switchControl(enrichmentPrefs.auto,'Auto-enrich qualified accounts','data-st="enrichment-auto"')+'</div></section>'
      +Object.entries(waterfalls).map(([type,providers])=>'<section class="st-group"><div class="st-group-title"><span>'+I(type==='email'?'mail':'sparkle')+'</span><div><h2>'+(type==='email'?'Email':'Phone')+' waterfall</h2><p>Drag to reorder. Providers run from top to bottom.</p></div><span class="st-exclusion-actions"><button class="btn ghost sm" data-st="enrichment-reset" data-type="'+type+'">Reset</button><button class="btn ghost sm" data-st="provider-add" data-type="'+type+'">'+I('plus')+' Add provider</button></span></div><div class="st-provider-list st-enrichment-list">'+providers.map((p,i)=>'<article data-provider-row="'+p[0]+'" data-channel="'+type+'"><button class="st-icon-btn st-provider-drag" aria-grabbed="false" aria-label="Drag '+E(p[1])+' in '+type+' waterfall" title="Drag to reorder · Alt + ↑/↓ also work">'+I('grip')+'</button><i>'+(i+1)+'</i>'+brandMark(p[0],true)+'<div><strong>'+E(p[1])+'</strong><small>'+(p[2]===null?'Credits not configured':p[2]+' cr / row')+'</small></div><div class="st-provider-actions"><button class="st-icon-btn" data-st="provider-move" data-type="'+type+'" data-id="'+p[0]+'" data-direction="-1" aria-label="Move '+p[1]+' up in '+type+' waterfall" '+(!i?'disabled':'')+'>'+I('chevU')+'</button><button class="st-icon-btn" data-st="provider-move" data-type="'+type+'" data-id="'+p[0]+'" data-direction="1" aria-label="Move '+p[1]+' down in '+type+' waterfall" '+(i===providers.length-1?'disabled':'')+'>'+I('chevD')+'</button><button class="st-icon-btn" data-st="provider-remove" data-type="'+type+'" data-id="'+p[0]+'" aria-label="Remove '+p[1]+' from '+type+' waterfall">'+I('x')+'</button></div>'+switchControl(!enrichmentPrefs.disabled[type+':'+p[0]],p[1]+' '+type+' provider','data-st="provider-toggle" data-type="'+type+'" data-id="'+p[0]+'"')+'</article>').join('')+(!providers.length?'<p class="st-feedback">No providers. Add a provider to build this waterfall.</p>':'')+'</div><div class="st-setting-row"><div><strong>'+(type==='email'?'Email':'Phone')+' validation</strong><span>'+E(providerCatalog[type].find(p=>p[0]===enrichmentPrefs.validators[type])?.[1]||'Not configured')+'</span></div><button class="btn ghost sm" data-st="provider-validation" data-type="'+type+'">'+I('edit')+' Edit</button></div></section>').join('');
  }
  function enrichmentModal(){
    const m=state.modal;if(!m||!m.type.startsWith('provider-'))return '';
    const channel=m.channel,label=channel==='email'?'email':'phone';
    if(m.type==='provider-add'){const options=enrichmentOptions('provider-source');return dialogFrame('Add '+label+' provider',options.length?'<div class="st-form-field"><span>Provider</span>'+choiceField('provider-source','provider-source','','Provider')+'</div><div class="st-form-field"><span>Position</span>'+choiceField('provider-position','provider-position','0','Position')+'</div>':'<p class="st-feedback">All available providers are already in this waterfall.</p>',options.length?'<button class="btn primary sm" data-st="provider-save">Add provider</button>':'');}
    if(m.type==='provider-validation')return dialogFrame('Choose '+label+' validator','<p class="st-feedback">Select the source used to validate '+(channel==='email'?'email addresses.':'phone numbers.')+'</p><div class="st-form-field"><span>Validation source</span>'+choiceField('provider-validator','provider-validator',enrichmentPrefs.validators[channel]||'none','Validation source')+'</div>','<button class="btn primary sm" data-st="provider-save-validation">Save changes</button>');
    if(m.type==='provider-remove'){const p=waterfalls[channel].find(p=>p[0]===m.id);return dialogFrame('Remove provider?','<p class="st-feedback">Remove '+E(p?.[1])+' from the '+label+' waterfall? You can add it again later.</p>','<button class="btn primary sm" data-st="provider-confirm-remove">Remove</button>');}
    return '';
  }
  function providerRows(channel){return [...document.querySelectorAll('[data-provider-row]')].filter(row=>row.dataset.channel===channel);}
  function providerAnnouncement(message){
    let region=document.getElementById('stProviderStatus');
    if(!region){region=document.createElement('span');region.id='stProviderStatus';region.className='sx-visually-hidden';region.setAttribute('role','status');region.setAttribute('aria-live','polite');document.body.appendChild(region);}
    region.textContent=message;
  }
  function moveEnrichmentProvider(channel,id,target,focusSelector='.st-provider-drag'){
    const list=waterfalls[channel],index=list?.findIndex(p=>p[0]===id);if(!isAdmin()||index<0||!list||!Number.isInteger(target)||target<0||target>=list.length||target===index)return;
    const before=new Map(providerRows(channel).map(row=>[row.dataset.providerRow,row.getBoundingClientRect().top]));
    const [provider]=list.splice(index,1);list.splice(target,0,provider);persistEnrichment();draw();
    const rows=providerRows(channel),reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    rows.forEach(row=>{
      const delta=before.get(row.dataset.providerRow)-row.getBoundingClientRect().top;
      if(delta&&!reduced)row.animate?.([{transform:'translateY('+delta+'px)'},{transform:'translateY(0)'}],{duration:240,easing:'cubic-bezier(.16,1,.3,1)'});
      if(row.dataset.providerRow!==id)return;
      row.classList.add('st-provider-moved');setTimeout(()=>row.classList.remove('st-provider-moved'),760);
      const control=row.querySelector(focusSelector);(control&&!control.disabled?control:row.querySelector('.st-provider-drag'))?.focus({preventScroll:true});
    });
    if(rows.length)providerAnnouncement(provider[1]+' moved to position '+(target+1)+' of '+list.length+' in the '+channel+' waterfall.');
  }
  function enrichmentAction(action,button){
    if(!['enrichment-auto','enrichment-reset','provider-add','provider-save','provider-validation','provider-save-validation','provider-remove','provider-confirm-remove','provider-move','provider-toggle'].includes(action))return false;
    if(!isAdmin())return true;
    const type=button.dataset.type||state.modal?.channel,id=button.dataset.id;
    if(action==='enrichment-auto'){enrichmentPrefs.auto=!enrichmentPrefs.auto;}
    if(action==='enrichment-reset'){waterfalls[type]=structuredClone(defaultWaterfalls[type]);}
    if(action==='provider-toggle'){const key=type+':'+id;enrichmentPrefs.disabled[key]=!enrichmentPrefs.disabled[key];}
    if(['provider-add','provider-validation','provider-remove'].includes(action)){state.modal={type:action,channel:type,id};draw();return true;}
    if(action==='provider-move'){moveEnrichmentProvider(type,id,waterfalls[type].findIndex(p=>p[0]===id)+Number(button.dataset.direction),'[data-direction="'+button.dataset.direction+'"]');return true;}
    if(action==='provider-save'){
      const source=document.querySelector('[data-st-field="provider-source"]').value,index=Number(document.querySelector('[data-st-field="provider-position"]').value),provider=providerCatalog[type].find(p=>p[0]===source);
      if(!provider){teamError('Choose a provider.');return true;}if(waterfalls[type].some(p=>p[0]===source)){teamError('This provider is already in the waterfall.');return true;}
      waterfalls[type].splice(Math.min(Math.max(index,0),waterfalls[type].length),0,[...provider]);state.modal=null;
    }
    if(action==='provider-confirm-remove'){waterfalls[type]=waterfalls[type].filter(p=>p[0]!==state.modal.id);state.modal=null;}
    if(action==='provider-save-validation'){const source=document.querySelector('[data-st-field="provider-validator"]').value;if(source!=='none'&&!providerCatalog[type].some(p=>p[0]===source))return true;enrichmentPrefs.validators[type]=source==='none'?'':source;state.modal=null;}
    persistEnrichment();draw();return true;
  }
  // Same pointer-capture, preview, insertion cue and arrival grammar as table-column-dnd.
  document.addEventListener('dragstart',e=>{if(e.target.closest?.('.st-provider-drag'))e.preventDefault();});
  document.addEventListener('keydown',e=>{
    const row=e.target.closest?.('.st-provider-drag')?.closest('[data-provider-row]');
    if(!row||!e.altKey||!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();moveEnrichmentProvider(row.dataset.channel,row.dataset.providerRow,waterfalls[row.dataset.channel].findIndex(p=>p[0]===row.dataset.providerRow)+(e.key==='ArrowUp'?-1:1));
  });
  document.addEventListener('pointerdown',e=>{
    const handle=e.target.closest?.('.st-provider-drag'),source=handle?.closest('[data-provider-row]');
    if(!source||e.button!==0||!isAdmin())return;
    e.preventDefault();handle.focus({preventScroll:true});handle.setPointerCapture(e.pointerId);
    const channel=source.dataset.channel,id=source.dataset.providerRow,list=source.parentElement,scroller=source.closest('.st-main');
    let target=null,before=true,active=false,preview=null,frame=0,last={clientX:e.clientX,clientY:e.clientY};
    source.classList.add('st-provider-held');
    const clearTarget=()=>{target?.classList.remove('st-provider-drop-before','st-provider-drop-after');target=null;};
    const update=()=>{
      clearTarget();const hit=document.elementFromPoint(last.clientX,last.clientY)?.closest('[data-provider-row]');
      if(!hit||hit.parentElement!==list||hit===source)return;
      target=hit;const rect=hit.getBoundingClientRect();before=last.clientY<rect.top+rect.height/2;
      hit.classList.add(before?'st-provider-drop-before':'st-provider-drop-after');
    };
    const start=()=>{
      if(active||!source.isConnected)return;active=true;
      source.classList.add('st-provider-dragging');handle.setAttribute('aria-grabbed','true');document.documentElement.classList.add('st-provider-drag-active');
      preview=document.createElement('div');preview.className='sx-column-drag-preview table-column-drag-preview st-provider-preview';preview.setAttribute('aria-hidden','true');
      preview.innerHTML=I('grip')+brandMark(id,true)+'<span>'+E(source.querySelector('strong').textContent)+'</span>';document.body.appendChild(preview);
      preview.style.transform='translate3d('+(last.clientX+12)+'px,'+(last.clientY-20)+'px,0)';
      providerAnnouncement('Picked up '+source.querySelector('strong').textContent+'. Drag to a new position. Escape cancels.');
    };
    const scroll=()=>{
      if(!source.isConnected){cancel();return;}
      if(scroller){const r=scroller.getBoundingClientRect(),edge=40;
        if(last.clientX>=r.left&&last.clientX<=r.right&&last.clientY>=r.top&&last.clientY<=r.bottom){
          const speed=last.clientY>r.bottom-edge?Math.ceil(10*(last.clientY-r.bottom+edge)/edge):last.clientY<r.top+edge?-Math.ceil(10*(r.top+edge-last.clientY)/edge):0;
          if(speed){scroller.scrollTop+=speed;update();}
        }
      }frame=requestAnimationFrame(scroll);
    };
    const hold=setTimeout(()=>{start();frame=requestAnimationFrame(scroll);},180);
    const move=p=>{
      if(p.pointerId!==e.pointerId)return;last={clientX:p.clientX,clientY:p.clientY};
      if(!active&&Math.hypot(p.clientX-e.clientX,p.clientY-e.clientY)<8)return;
      clearTimeout(hold);start();if(!frame)frame=requestAnimationFrame(scroll);
      preview.style.transform='translate3d('+(p.clientX+12)+'px,'+(p.clientY-20)+'px,0)';update();
    };
    const cleanup=()=>{
      clearTimeout(hold);cancelAnimationFrame(frame);clearTarget();preview?.remove();source.classList.remove('st-provider-held','st-provider-dragging');handle.setAttribute('aria-grabbed','false');document.documentElement.classList.remove('st-provider-drag-active');
      handle.removeEventListener('pointermove',move);handle.removeEventListener('pointerup',end);handle.removeEventListener('pointercancel',cancel);handle.removeEventListener('lostpointercapture',cancel);document.removeEventListener('keydown',key);window.removeEventListener('blur',cancel);
      if(handle.hasPointerCapture(e.pointerId))handle.releasePointerCapture(e.pointerId);
    };
    const cancel=()=>{cleanup();if(active)providerAnnouncement('Reorder cancelled.');};
    const end=p=>{
      if(p.pointerId!==e.pointerId)return;p.preventDefault();last={clientX:p.clientX,clientY:p.clientY};if(active)update();
      const items=waterfalls[channel].filter(p=>p[0]!==id),at=target?items.findIndex(p=>p[0]===target.dataset.providerRow)+(before?0:1):-1;
      cleanup();if(active&&at>=0)moveEnrichmentProvider(channel,id,at);else if(active)providerAnnouncement('Order unchanged.');
    };
    const key=p=>{if(p.key==='Escape'){p.preventDefault();cancel();}};
    handle.addEventListener('pointermove',move);handle.addEventListener('pointerup',end);handle.addEventListener('pointercancel',cancel);handle.addEventListener('lostpointercapture',cancel);document.addEventListener('keydown',key);window.addEventListener('blur',cancel);
  });
  function integrations(){return `${header('Integrations','Connect systems and keep product-specific controls with their connector.')}<div class="st-connector-grid"><article>${brandMark('salesforce')}<div><strong>Salesforce</strong><span>Connected · Last synced 8 minutes ago</span></div>${badge('Connected','green')}<button class="btn ghost sm" data-st="connector" data-name="Salesforce">Manage</button><div class="st-connector-setting"><span><b>Sandbox mode</b><small>Sync with a Salesforce sandbox instead of production.</small></span>${switchControl(false,'Salesforce sandbox mode')}</div></article><article>${brandMark('google')}<div><strong>Google Workspace</strong><span>Mailbox and calendar connected</span></div>${badge('Connected','green')}<button class="btn ghost sm" data-st="connector" data-name="Google Workspace">Manage</button></article><article>${brandMark('slack')}<div><strong>Slack</strong><span>Notifications connected to #sales-signals</span></div>${badge('Connected','green')}<button class="btn ghost sm" data-st="connector" data-name="Slack">Manage</button></article></div>`}
  function placeholder(title){return `${header(title,'This section is not available in this preview.')}<div class="st-empty tall">${I('settings')}<strong>${E(title)}</strong><span>Use the existing product for this section.</span></div>`}

  // Existing source-prototype content; unavailable live operations are explicitly disabled.
  const sourceFields=[
    ['Account tier','account_tier','Picklist','Account','A / B / C'],
    ['Renewal date','renewal_date','Date','Account','—'],
    ['Champion strength','champion_strength','Number','Contact','1–5'],
    ['Compliance reviewed','compliance_reviewed','Boolean','Account','true / false'],
    ['Buying persona','buying_persona','Picklist','Contact','EB / Champion / User']
  ];
  function tableHeading(label){const icons={'Account / domain':'building','Email / LinkedIn':'mail','Member':'users','Roles':'roleShield','Status':'check','Last activity':'clock','Mailbox':'mail','Name':'code','Environment':'code','Created by':'user','Created':'clock','Last used':'clock','Expires':'clock','Scopes':'roleShield','Domain':'building','SPF':'roleShield','DKIM':'roleShield','DMARC':'roleShield','Tracking domain':'link','Daily cap':'mail','Sent today':'mail','Bounce':'mail','Complaints':'bell','Inbox':'mail','Field':'columns','Key':'code','Type':'text','Category':'list','Values':'list','Date':'clock','Amount':'dollar','Seat':'user','Invites today':'users','Messages':'mail','Pending':'clock','Invite cap':'users','Value':'text','Reason':'text','Added by':'user'};return label==='Actions'?'<th data-column-dnd-fixed>Actions</th>':'<th><span class="hwrap">'+I(icons[label]||'list','ic xs')+'<span>'+E(label)+'</span></span></th>'}
  function referenceTable(heads,rows){return '<div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+heads.map(tableHeading).join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((cell,index)=>'<td>'+(['Domain','Tracking domain'].includes(heads[index])&&cell!=='Not set'?domainIdentity(cell):E(cell))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'}

  const isAdmin=()=>state.previewRole==='Admin';
  function visibleNavGroups(){return navGroups.map(([name,items])=>[name,items.filter(([id])=>(isAdmin()||['account','setup','members','notifications','api'].includes(id)))]).filter(([,items])=>items.length)}
  function boundaryButton(label){return '<button class="btn ghost sm" data-st="source-boundary" data-name="'+E(label)+'">'+E(label)+'</button>'}
  function group(title,icon,body){return '<section class="st-group"><div class="st-group-title"><span>'+I(icon)+'</span><h2>'+E(title)+'</h2></div>'+body+'</section>'}
  function rules(items){return items.map(([name,copy])=>'<div class="st-setting-row"><div><strong>'+E(name)+'</strong><span>'+E(copy)+'</span></div>'+switchControl(true,name)+'</div>').join('')}
  const fieldStorageKey='sprouts-settings-fields-v1';
  let fieldOverrides={};
  try{fieldOverrides=JSON.parse(localStorage.getItem(fieldStorageKey)||'{}')||{};}catch{}
  state.fieldCategory='Account';
  function customFields(){
    const seeds=sourceFields.map(r=>({name:r[0],key:r[1],type:({Picklist:'Select',Boolean:'Yes/No'})[r[2]]||r[2],entity:r[3]==='Contact'?'contacts':'accounts',options:r[2]==='Picklist'?r[4].split(' / ').join('\n'):'',example:r[4],values:{},seed:true,...fieldOverrides[r[1]]}));
    return [...seeds,...(window.ColumnStudio?.columns||[]).map(c=>({...c,seed:false}))];
  }
  function fieldProtection(field){
    if(field.seed)return 'Usage has not been verified for this existing field. Check its dependencies before deleting.';
    if(field.output||field.mode==='ai'||field.future||(field.refresh&&field.refresh!=='Off'))return 'This field is used by a calculation or enrichment. Remove the dependency before deleting.';
    if(Object.values(field.values||{}).some(value=>value!==''&&value!==null&&value!==undefined))return 'This field contains account or contact data. Clear its values before deleting.';
    return '';
  }
  function fieldIconLabel(label,type){return '<span class="st-field-icon-label">'+(type?window.ColumnStudio?.dataTypeIcon?.(type)||I('text'):I('columns'))+'<span>'+E(label)+'</span></span>';}
  function fields(){
    const all=customFields(),category=state.fieldCategory==='Contact'?'contacts':'accounts';
    const rows=all.filter(f=>(f.entity||'accounts')===category&&[f.name,f.key,f.type,f.options].join(' ').toLowerCase().includes(state.fieldQuery.toLowerCase()));
    return header('Custom fields','Manage the fields your team uses on accounts and contacts.','<button class="btn primary sm" data-st="field-add">'+I('plus')+' Add column</button>')
      +'<div class="st-toolbar"><div class="seg st-segments">'+[['Account','Accounts','accounts'],['Contact','Contacts','contacts']].map(([value,label,entity])=>'<button data-st="field-category" data-value="'+value+'" aria-pressed="'+(category===entity)+'" class="'+(category===entity?'on':'')+'">'+label+' ('+all.filter(f=>(f.entity||'accounts')===entity).length+')</button>').join('')+'</div><label class="st-search grow">'+I('search')+'<input data-st-input="field-search" value="'+E(state.fieldQuery)+'" aria-label="Search custom fields" placeholder="Search custom fields"></label></div>'
      +'<div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+['Field','Key','Type','Values','Actions'].map(tableHeading).join('')+'</tr></thead><tbody>'+rows.map(f=>'<tr><td>'+fieldIconLabel(f.name)+'</td><td>'+E(f.key)+'</td><td>'+fieldIconLabel(f.type,f.type)+'</td><td>'+E(f.options?.split('\n').join(' / ')||f.example||'—')+'</td><td><button class="st-icon-btn" aria-haspopup="menu" data-st="field-actions" data-id="'+E(f.key)+'" aria-label="Actions for '+E(f.name)+'">'+I('more')+'</button></td></tr>').join('')+'</tbody></table></div>'
      +(rows.length?'':'<div class="st-empty"><strong>No fields found</strong><span>Try another search or add a column.</span></div>')
      +(state.deletedField?'<p class="st-feedback" role="status">Field deleted. <button class="btn ghost sm" data-st="field-undo">Undo</button></p>':'');
  }
  function fieldModal(){
    if(!['field-actions','field-delete'].includes(state.modal?.type))return '';
    const field=customFields().find(f=>f.key===state.modal.id);if(!field)return '';
    const reason=fieldProtection(field);
    if(state.modal.type==='field-actions')return actionMenu('Field actions','<button data-st="field-edit" data-id="'+E(field.key)+'">Edit</button><button data-st="field-delete" data-id="'+E(field.key)+'" '+(reason?'aria-disabled="true" title="'+E(reason)+'"':'')+'>'+I('x','ic sm')+'<span>Delete</span></button>');
    return dialogFrame('Delete field?','<p class="st-feedback">Delete '+E(field.name)+'? This empty field will be removed from your custom columns.</p>','<button class="btn primary sm" data-st="field-confirm-delete" data-id="'+E(field.key)+'">Delete field</button>');
  }
  function fieldAction(action,button){
    if(!['field-add','field-edit','field-delete','field-confirm-delete','field-actions','field-category','field-undo'].includes(action))return false;
    if(!isAdmin())return true;
    if(action==='field-undo'){if(state.deletedField){window.ColumnStudio.columns.push(state.deletedField);window.ColumnStudio.persist();state.deletedField=null;draw();}return true;}
    const id=button.dataset.id,field=customFields().find(f=>f.key===id);
    if(action==='field-category'){state.fieldCategory=button.dataset.value;draw();return true;}
    if(action==='field-actions'){if(field)openActionMenu(button,{type:'field-actions',id});return true;}
    if(action==='field-delete'||action==='field-confirm-delete'){
      if(!field||fieldProtection(field))return true;
      if(action==='field-delete'){state.modal={type:'field-delete',id};draw();return true;}
      const list=window.ColumnStudio.columns,index=list.findIndex(f=>f.key===id);
      if(index>=0){state.deletedField=list.splice(index,1)[0];const saved=window.ColumnStudio.persist();toast(saved?'Field deleted.':'Field deleted for this session. Browser storage is unavailable.');}
      state.modal=null;draw();return true;
    }
    if(action==='field-edit'&&!field)return true;
    if(!window.ColumnStudio?.openSettings){toast('The column editor is unavailable. Reload and try again.');return true;}
    const trigger=action==='field-add'?button:document.querySelector('[data-st="field-add"]');
    state.modal=null;draw();
    window.ColumnStudio.openSettings(trigger,{
      entity:field?.entity||(state.fieldCategory==='Contact'?'contacts':'accounts'),column:field,
      validate:draft=>customFields().some(f=>f.key!==draft.key&&(f.entity||'accounts')===draft.entity&&f.name.trim().toLowerCase()===draft.name.toLowerCase())?'A field with this name already exists.':field&&fieldProtection(field)&&draft.type!==field.type?'This field is in use or has unverified dependencies. Its data type cannot be changed.':field?.seed&&draft.options!==field.options?'Choices cannot be changed until existing usage is verified.':null,
      ...(field?.seed?{commit:draft=>{fieldOverrides[field.key]={name:draft.name,description:draft.description};try{localStorage.setItem(fieldStorageKey,JSON.stringify(fieldOverrides));}catch{return 'Could not save this field. Please try again.';}toast('Field updated.');}}:{}),
      onSaved:()=>{draw();document.querySelector('[data-st="field-add"]')?.focus();}
    });return true;
  }
  function billing(){return header('Billing & credits','Plan, credit usage and invoices.',boundaryButton('Manage plan'))+group('Enterprise','dollar','<div class="st-setting-row"><strong>$2,400 / month</strong>'+badge('Active','green')+'</div><div class="st-setting-row"><div><strong>Credits</strong><span>48.2K of 80K used this month</span></div><progress value="48.2" max="80" aria-label="Credit usage"></progress></div>')+group('Invoices','dollar',referenceTable(['Date','Amount','Status'],[['Jun 1, 2026','$2,400','Paid'],['May 1, 2026','$2,400','Paid'],['Apr 1, 2026','$2,400','Paid']]))+'<p class="st-feedback">Reference plan data. Payments and invoice downloads are not connected in this preview.</p>'}
  const keys=[
    {name:'packagetest',env:'live',owner:'Ashwini Singh',created:'Aug 13, 2026',last:'Aug 13, 2026',expires:'Nov 11, 2026',scopes:['search.read','usage.read']},
    {name:'billing-service',env:'live',owner:'Kartikay Dhar',created:'Aug 12, 2026',last:'Aug 12, 2026',expires:'Nov 10, 2026',scopes:['search.read','entities.read']},
    {name:'warehouse-sync',env:'live',owner:'Kartikay Dhar',created:'Aug 12, 2026',last:'2 hours ago',expires:'Nov 10, 2026',scopes:['search.read','usage.read']},
    {name:'staging-harness',env:'test',owner:'Dharam Kapila',created:'Aug 12, 2026',last:'Never',expires:'Nov 10, 2026',scopes:['search.read']}
  ];
  const keyLimits={second:1,minute:10,hour:50,day:100};
  try{const saved=JSON.parse(localStorage.getItem('sprouts-settings-api-v2')||'null');if(Array.isArray(saved))keys.splice(0,keys.length,...saved);}catch{}
  keys.forEach((k,i)=>{k.id=k.id||'key-'+i;k.status=k.status||'active';k.limits=k.limits||{...keyLimits};k.history=k.history||[{event:'Created',at:k.created,actor:k.owner}];});
  keys.forEach(k=>{if(/^key-[0-3]$/.test(k.id)&&k.history.length===1&&k.history[0].event==='Created')k.history.unshift({event:'Regenerated',at:'2026-09-28T10:30:00+05:30',actor:k.owner,demo:true},{event:'Usage limits updated',at:'2026-09-21T14:15:00+05:30',actor:k.owner,demo:true},{event:'Reactivated',at:'2026-09-18T09:00:00+05:30',actor:k.owner,demo:true},{event:'Disabled',at:'2026-09-17T16:00:00+05:30',actor:k.owner,demo:true});});
  function keyStatus(k){return k.status==='revoked'?'Revoked':new Date(k.expires).getTime()<Date.now()?'Expired':k.status==='disabled'?'Disabled':'Active';}
  function keyAudit(k,event){k.history.unshift({event,at:new Date().toISOString(),actor:state.members[0].name});}
  function persistKeys(){try{localStorage.setItem('sprouts-settings-api-v2',JSON.stringify(keys));}catch{toast('Saved for this session only.');}}
  function apiKeys(){return header('API keys','Manage access, expiry and usage limits.','<button class="btn primary sm" data-st="create-key">'+I('plus')+' Create key</button>')+'<div class="st-table-wrap st-api-table"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+['Name','Environment','Status','Last used','Expires','Actions'].map(tableHeading).join('')+'</tr></thead><tbody>'+keys.map(k=>'<tr><td><span class="st-field-icon-label">'+I('code')+'<span>'+E(k.name)+'<small class="st-exclusion-meta">'+E(k.scopes.join(' · '))+'</small></span></span></td><td>'+badge(k.env==='live'?'Live':'Test')+'</td><td>'+badge(keyStatus(k),keyStatus(k)==='Active'?'green':'neutral')+'</td><td>'+E(k.last)+'</td><td>'+E(k.expires)+'</td><td><span class="st-exclusion-actions">'+(isAdmin()?'<button class="st-icon-btn" data-st="key-edit" data-id="'+E(k.id)+'" aria-label="Edit '+E(k.name)+'">'+I('edit')+'</button>':'')+'<button class="st-icon-btn" data-st="key-history" data-id="'+E(k.id)+'" aria-label="History for '+E(k.name)+'">'+I('clock')+'</button></span></td></tr>').join('')+'</tbody></table></div>';}
  function keyCalendar(date,selected){
    const y=date.getFullYear(),m=date.getMonth(),offset=new Date(y,m,1).getDay(),count=new Date(y,m+1,0).getDate(),today=new Date();today.setHours(0,0,0,0);
    return '<div class="pop st-key-calendar" role="group" aria-label="Expiry calendar"><div class="st-calendar-head"><button type="button" class="st-icon-btn" data-st="key-month" data-step="-1" aria-label="Previous month">'+I('arrowL')+'</button><strong>'+date.toLocaleDateString('en-GB',{month:'long',year:'numeric'})+'</strong><button type="button" class="st-icon-btn" data-st="key-month" data-step="1" aria-label="Next month">'+I('chevR')+'</button></div><div class="st-calendar-days">'+['Su','Mo','Tu','We','Th','Fr','Sa'].map(d=>'<small>'+d+'</small>').join('')+Array.from({length:offset},()=>'<span></span>').join('')+Array.from({length:count},(_,i)=>{const day=i+1,value=y+'-'+String(m+1).padStart(2,'0')+'-'+String(day).padStart(2,'0');return '<button type="button" data-st="key-date-select" data-value="'+value+'" aria-label="'+value+'" aria-pressed="'+(value===selected)+'" '+(new Date(y,m,day)<today?'disabled':'')+'>'+day+'</button>';}).join('')+'</div></div>';
  }
  document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.st-key-date,.st-key-calendar')){const host=document.querySelector('.st-key-calendar-host');if(host)host.innerHTML='';document.querySelector('[data-st="key-calendar"]')?.setAttribute('aria-expanded','false');}if(!e.target.closest?.('.st-key-actions'))document.querySelector('.st-key-actions')?.removeAttribute('open');});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.st-key-calendar')){e.stopImmediatePropagation();document.querySelector('.st-key-calendar-host').innerHTML='';const trigger=document.querySelector('[data-st="key-calendar"]');trigger.setAttribute('aria-expanded','false');trigger.focus();}},true);
  function keyModal(){
    
    const m=state.modal;if(!m||!m.type.startsWith('key-'))return '';
    const k=keys.find(k=>k.id===m.id);
    if(m.type==='key-history')return dialogFrame('API key history','<div class="st-key-summary"><span>'+I('key')+'</span><div><strong>'+E(k.name)+'</strong><small>'+E(k.env==='live'?'Live environment':'Test environment')+' · '+k.history.length+' events</small></div>'+badge(keyStatus(k),keyStatus(k)==='Active'?'green':'neutral')+'</div><div class="st-key-history">'+k.history.map(h=>'<article><span class="st-history-dot">'+I(h.event==='Created'?'plus':h.event==='Regenerated'?'key':h.event==='Reactivated'?'check':h.event==='Disabled'?'eyeOff':'edit')+'</span><div><strong>'+E(h.event)+(h.demo?'<span class="st-history-demo">Demo</span>':'')+'</strong><small>'+E(h.actor)+'</small><time>'+E(h.at.includes('T')?new Date(h.at).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}):h.at)+'</time></div></article>').join('')+'</div>').replace('>Cancel</button>','>Done</button>');
    if(m.type==='key-confirm')return dialogFrame(m.operation==='revoke'?'Revoke API key?':'Regenerate API key?','<p>'+E(k.name)+'</p><p class="st-feedback">'+(m.operation==='revoke'?'This permanently disables this demo key. Its history will remain available.':'This replaces the demo key version. In production, the previous secret would stop working.')+'</p><p class="st-feedback">No live credential will be changed.</p>','<button class="btn primary sm" data-st="key-confirm-save">'+(m.operation==='revoke'?'Revoke':'Regenerate')+'</button>');
    if(m.type!=='key-form')return '';
    const d=k||{name:'',env:'test',scopes:[],expires:new Date(Date.now()+90*86400000).toISOString().slice(0,10),limits:{...keyLimits}},readonly=k&&k.status==='revoked';
    const date=new Date(d.expires);const expiry=/^\d{4}-\d{2}-\d{2}$/.test(d.expires)?d.expires:Number.isNaN(date.getTime())?'':[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
    return dialogFrame(k?'Edit API key':'Create API key','<div class="st-key-form"><div class="st-key-summary"><span>'+I('key')+'</span><div><strong>Access configuration</strong><small>Manage permissions and request limits</small></div>'+badge(k?keyStatus(k):'New',k&&keyStatus(k)==='Active'?'green':'neutral')+'</div><label>Name<input data-st-field="key-name" maxlength="80" value="'+E(d.name)+'" '+(readonly?'disabled':'')+' placeholder="e.g. Warehouse sync"></label><div class="st-key-grid"><div class="st-key-field"><span>Environment</span>'+choiceField('key-env','key-env',d.env,'Environment').replace('data-st="open-choice"','data-st="open-choice" '+(k?'disabled':''))+'</div><div class="st-key-field st-key-date"><span>Expiry date</span><input type="hidden" data-st-field="key-date" value="'+expiry+'"><button class="st-choice-trigger" type="button" data-st="key-calendar" '+(readonly?'disabled':'')+' aria-label="Choose expiry date" aria-expanded="false"><span>'+E(new Date(expiry+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))+'</span>'+I('calendar')+'</button><div class="st-key-calendar-host"></div></div></div><fieldset><legend>Scopes</legend>'+['search.read','entities.read','usage.read'].map(s=>'<label class="st-key-scope st-access-check"><input type="checkbox" data-key-scope="'+s+'" '+(d.scopes.includes(s)?'checked':'')+' '+(readonly?'disabled':'')+'><span class="us-checkbox" aria-hidden="true">'+I('check')+'</span><span>'+({'search.read':'Search & similar','entities.read':'Entity lookups','usage.read':'Usage & credits'}[s])+'<small>'+s+'</small></span></label>').join('')+'</fieldset><fieldset><legend>Usage limits · records</legend><div class="st-key-grid">'+Object.entries(keyLimits).map(([period,n])=>'<label>Per '+period+'<input type="number" min="1" step="1" data-key-limit="'+period+'" value="'+d.limits[period]+'" '+(readonly?'disabled':'')+'><small>Default: '+n+'</small></label>').join('')+'</div></fieldset>'+(k&&!readonly?'<details class="st-key-actions"><summary>Key actions '+I('chevD')+'</summary><div class="pop"><button class="pop-item" data-st="key-toggle" data-id="'+k.id+'" '+(keyStatus(k)==='Expired'?'disabled':'')+'>'+I(k.status==='disabled'?'check':'eyeOff')+(k.status==='disabled'?'Enable key':'Disable key')+'</button><button class="pop-item" data-st="key-regenerate" data-id="'+k.id+'">'+I('key')+'Regenerate key</button><button class="pop-item st-key-danger" data-st="key-revoke" data-id="'+k.id+'">'+I('x')+'Revoke key</button></div></details>':'')+'<p id="stKeyError" class="st-key-error" role="alert"></p></div>',readonly?'':'<button class="btn primary sm" data-st="key-save">'+(k?'Save':'Create key')+'</button>');
  }
  function keyAction(action,button){
    if(action==='key-calendar'||action==='key-month'||action==='key-date-select'){
      const host=document.querySelector('.st-key-calendar-host'),input=document.querySelector('[data-st-field="key-date"]'),trigger=document.querySelector('[data-st="key-calendar"]');
      if(action==='key-date-select'){input.value=button.dataset.value;trigger.querySelector('span').textContent=new Date(input.value+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});host.innerHTML='';trigger.setAttribute('aria-expanded','false');trigger.focus();return true;}
      if(action==='key-calendar'&&host.innerHTML){host.innerHTML='';trigger.setAttribute('aria-expanded','false');return true;}
      const date=action==='key-month'?new Date(Number(host.dataset.year),Number(host.dataset.month)+Number(button.dataset.step),1):new Date(input.value+'T12:00:00');
      host.dataset.year=date.getFullYear();host.dataset.month=date.getMonth();host.innerHTML=keyCalendar(date,input.value);document.querySelector('.st-overlay').appendChild(host);
      const calendar=host.firstElementChild,rect=trigger.getBoundingClientRect(),height=calendar.getBoundingClientRect().height,top=rect.bottom+height+12<=window.innerHeight?rect.bottom+4:Math.max(12,rect.top-height-4);
      Object.assign(calendar.style,{left:Math.max(12,Math.min(rect.right-280,window.innerWidth-292))+'px',top:top+'px'});
      trigger.setAttribute('aria-expanded','true');return true;
    }
    if(action!=='create-key'&&!action.startsWith('key-'))return false;
    if(action!=='key-history'&&!isAdmin())return true;
    const id=button.dataset.id||state.modal?.id,k=keys.find(k=>k.id===id);
    if(action==='create-key'||action==='key-edit'){state.modal={type:'key-form',id:k?.id};draw();return true;}
    if(action==='key-history'&&k){state.modal={type:'key-history',id};draw();return true;}
    if(action==='key-save'){
      const get=n=>document.querySelector('[data-st-field="'+n+'"]').value,name=get('key-name').trim(),expires=get('key-date'),scopes=[...document.querySelectorAll('[data-key-scope]:checked')].map(x=>x.dataset.keyScope),limits={};
      Object.keys(keyLimits).forEach(p=>limits[p]=Number(document.querySelector('[data-key-limit="'+p+'"]').value));
      let error=!name?'Enter a key name.':keys.some(x=>x.id!==id&&x.name.toLowerCase()===name.toLowerCase())?'Use a unique key name.':!scopes.length?'Choose at least one scope.':!expires||new Date(expires+'T23:59:59').getTime()<=Date.now()?'Choose a future expiry date.':Object.values(limits).some(n=>!Number.isSafeInteger(n)||n<1)?'Usage limits must be positive whole numbers.':'';
      if(error){document.getElementById('stKeyError').textContent=error;return true;}
      if(k?.status==='revoked')return true;
      if(k){Object.assign(k,{name,expires,scopes,limits});keyAudit(k,'Updated');}
      else{const record={id:'key-'+Date.now(),name,env:get('key-env'),expires,scopes,limits,status:'active',owner:state.members[0].name,created:new Date().toISOString(),last:'Never',history:[]};keyAudit(record,'Created');keys.push(record);}
      persistKeys();state.modal=null;draw();toast(k?'Key updated.':'Demo key created. No usable secret was generated.');return true;
    }
    if(!k||k.status==='revoked')return true;
    if(action==='key-toggle'){if(keyStatus(k)==='Expired')return true;k.status=k.status==='disabled'?'active':'disabled';keyAudit(k,k.status==='active'?'Reactivated':'Disabled');persistKeys();state.modal=null;draw();return true;}
    if(action==='key-regenerate'||action==='key-revoke'){state.modal={type:'key-confirm',id,operation:action==='key-revoke'?'revoke':'regenerate'};draw();return true;}
    if(action==='key-confirm-save'){const revoke=state.modal.operation==='revoke';if(revoke)k.status='revoked';else k.version=(k.version||1)+1;keyAudit(k,revoke?'Revoked':'Regenerated');persistKeys();state.modal=null;draw();return true;}
    return true;
  }
  const mailboxRows=[
    ['kartikay@sprouts.ai','Google · 4,210 sent in 30 days','Sending','18 / 30','0.8%','0.02%','96%',30],
    ['ankit@sprouts.ai','Microsoft · 2,980 sent in 30 days','Sending','11 / 30','1.4%','0.05%','91%',30],
    ['sales@getsprouts.ai','Google · 3,650 sent in 30 days','Sending','22 / 30','1.1%','0.04%','93%',30],
    ['hello@getsprouts.ai','Auto-paused after 212 sends','Paused','0 / 0','5.4%','0.08%','84%',25],
    ['outreach@trysprouts.ai','Warm-up day 5 of 14 · 8/day now','Warming','6 / 8','—','—','—',30]
  ];
  function mailboxes(){return header('Mailboxes & domains','Manage sending capacity, domain health and mailbox protection.')+'<div class="st-toolbar">'+[['Google Workspace','google'],['Microsoft 365','microsoft'],['SMTP / IMAP',null]].map(([label,brand])=>'<button class="btn ghost sm st-connect-provider" data-st="source-boundary" data-name="'+label+'">'+(brand?brandMark(brand):I('mail'))+'<span>'+label+'</span></button>').join('')+'</div><p class="st-feedback">'+mailboxRows.filter(r=>r[2]==='Sending').length+' sending · '+mailboxRows.filter(r=>r[2]==='Paused').length+' paused · 1 warming · '+mailboxRows.reduce((total,r)=>total+(r[2]==='Sending'?r[7]:r[2]==='Warming'?8:0),0)+' emails/day. Safe cold volume: 20–30 emails per mailbox daily.</p><div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+['Mailbox','Status','Sent today','Bounce','Complaints','Inbox','Daily cap','Actions'].map(tableHeading).join('')+'</tr></thead><tbody>'+mailboxRows.map((r,i)=>'<tr><td><span class="co-cell"><span class="st-leading-icon">'+I('mail')+'</span><span><strong>'+E(r[0])+'</strong><small class="st-cell-meta">'+E(r[1])+'</small></span></span></td><td>'+badge(r[2],r[2]==='Sending'?'green':'amber')+'</td>'+r.slice(3,7).map(x=>'<td>'+E(x)+'</td>').join('')+'<td><button class="btn ghost sm" data-st="mailbox-cap" data-index="'+i+'">'+r[7]+'/day</button></td><td>'+(r[2]==='Warming'?'—':'<button class="btn ghost sm" data-st="mailbox-status" data-index="'+i+'">'+(r[2]==='Paused'?'Resume':'Pause')+'</button>')+'</td></tr>').join('')+'</tbody></table></div>'+group('Sending domains','mail',referenceTable(['Domain','SPF','DKIM','DMARC','Tracking domain'],[['sprouts.ai','Pass','Pass','Pass','track.sprouts.ai'],['getsprouts.ai','Pass','Pass','Missing','t.getsprouts.ai'],['trysprouts.ai','Pass','Pass','Pass','Not set']])+'<div class="st-toolbar"><button class="btn ghost sm" data-st="dns-record">Fix DMARC</button>'+boundaryButton('Set up tracking domain')+'</div>')+group('Protection','roleShield','<div class="st-setting-row"><div><strong>Pause when bounces pass</strong><span>Checked after 200 sends. Safe rate is under 2%.</span></div>'+meetingControl('bounce')+'</div><div class="st-setting-row"><div><strong>Pause when spam complaints reach</strong><span>Gmail enforces 0.3%. Stable senders stay under 0.1%.</span></div>'+meetingControl('spam')+'</div>'+rules([['Pause domain on blocklist','Daily checks of sending domains.'],['Skip failed verification at send time','Do not send to contacts that fail verification.'],['Pause out-of-office contacts','Resume after their return date.'],['Move in-flight contacts when a mailbox pauses','Use another mailbox in the same pool and start a new thread.']]))+group('Recent activity','bell',referenceTable(['When','Activity'],[['Today, 09:42','hello@getsprouts.ai auto-paused at 5.4% bounce; 14 contacts moved to sales.'],['Yesterday','getsprouts.ai has no DMARC record.'],['Sep 18','outreach@trysprouts.ai started a 14-day warm-up at 2/day.']]))}
  const seats=[
    ['Kartikay Dhar','Sales Navigator','Sending','18 / 25','31 / 60','34%','142','25/day'],
    ['Ankit Rao','Premium','Sending','12 / 20','22 / 50','28%','96','20/day'],
    ['Priya','Free · ramp week 2 of 3','Ramping','6 / 10','9 / 30','—','21','10/day'],
    ['Meera','Sales Navigator · session expired','Reconnect','0 / 25','0 / 60','31%','388','25/day']
  ];
  function linkedin(){return header('LinkedIn seats','Keep sending limits and safety controls with each seat.',boundaryButton('+ Connect seat'))+'<p class="st-feedback">Keep invitations around 20–25 per day. Caps are shared across campaigns; one seat owns each contact.</p><div class="st-table-wrap"><table class="grid st-table" data-column-reorder="off"><thead><tr>'+['Seat','Status','Invites today','Messages','Accepted · 30d','Pending','Invite cap','Actions'].map(tableHeading).join('')+'</tr></thead><tbody>'+seats.map((r,i)=>'<tr><td><span class="st-person">'+memberAvatar({name:r[0]})+'<span><strong>'+E(r[0])+'</strong><small class="st-cell-meta">'+E(r[1])+'</small></span></span></td><td>'+badge(r[2],r[2]==='Sending'?'green':'amber')+'</td>'+r.slice(3).map(x=>'<td>'+E(x)+'</td>').join('')+'<td>'+(r[2]==='Reconnect'?boundaryButton('Reconnect'):r[2]==='Ramping'?'—':'<button class="btn ghost sm" data-st="seat-status" data-index="'+i+'">'+(r[2]==='Paused'?'Resume':'Pause')+'</button>')+'</td></tr>').join('')+'</tbody></table></div>'+group('Seat protection','roleShield',rules([['Turn LinkedIn steps into tasks','When a seat is limited or disconnected.'],['Withdraw old invitations','Withdraw pending invitations after 21 days, spaced out.'],['Stop requests above 300 pending','Protect acceptance rate and account health.'],['Pause on a LinkedIn warning','Rest for 7 days, then ramp back up.']]))}
  const meetingOptions={bounce:['5%','8%','3%'],spam:['0.1%','0.2%','0.3%'],intro:['20 min','30 min','15 min'],demo:['30 min','15 min','20 min'],assignment:['Round-robin · Kartikay, Ankit','Account owner','Kartikay only'],demoAssignment:['Account owner','Kartikay only','Round-robin · Kartikay, Ankit'],buffer:['10 min','15 min','5 min'],notice:['4 hours','1 day','2 hours'],hours:['9:00–17:00','8:00–18:00','10:00–16:00']};
  const meetingChoice={};
  function meetingControl(key){return '<button class="btn ghost sm" data-st="meeting-cycle" data-key="'+key+'">'+E(meetingOptions[key][meetingChoice[key]||0])+'</button>'}
  function meetings(){return header('Meeting links','Booking links, availability and meeting outcomes.')+group('Calendar','link','<div class="st-setting-row"><strong>Google Calendar</strong>'+badge('Connected','green')+'</div>')+group('Booking links','link',[['Intro call','intro','intro','assignment'],['Product demo','demo','demo','demoAssignment']].map(([label,path,length,assignment])=>'<div class="st-setting-row"><div><strong>'+label+'</strong><span>sprouts.ai/meet/'+path+'</span></div><div class="st-meeting-controls"><label>Length '+meetingControl(length)+'</label><label>Who takes it '+meetingControl(assignment)+'</label><button class="st-icon-btn st-copy-meeting" data-st="copy-meeting" data-path="'+path+'" aria-label="Copy '+label+' link" title="Copy link">'+I('copy')+'</button></div></div>').join(''))+group('Availability','settings',[['Buffer between meetings','buffer'],['Minimum notice','notice'],['Bookable hours · rep timezone','hours']].map(([name,key])=>'<div class="st-setting-row"><strong>'+name+'</strong>'+meetingControl(key)+'</div>').join(''))+group('When a meeting is booked','bell',rules([['Stop outreach to the contact','Stop every channel.'],['Count the meeting in campaign results','Include the booking in campaign attribution.'],['Create a deal or move to Discovery','Update the connected CRM.'],['Post to #sales in Slack','Notify the sales team.']]))+'<p class="st-feedback">Reference booking links and availability. Calendar, CRM and Slack actions are not connected here.</p>'}

  function panel(){let markup=({account,members,roles,notifications,competitors,exclusions:exclusionsView,enrichment,integrations,fields,billing,api:apiKeys,mailboxes,linkedin,meetings}[state.section]||(()=>placeholder(navGroups.flatMap(g=>g[1]).find(x=>x[0]===state.section)?.[1]||'Settings')))();if(!isAdmin()){markup=markup.replace(/<button[^>]*data-st="(?:invite|member-actions|create-key)"[^>]*>[\s\S]*?<\/button>/g,'')}return markup}
  function shell(){return `<div class="st-page" id="settingsRoot"><div class="st-topbar"><button class="st-back" data-st="back" aria-label="Back" title="Back">${I('chevR','ic xs')}</button><div><span>Settings</span><small>Local prototype · no live changes</small></div><label class="st-search st-global-search">${I('search')}<input data-st-input="nav-search" placeholder="Search settings" aria-label="Search all settings"></label><span class="st-preview">Preview as <span class="seg st-segments">${['Admin','Member'].map(x=>`<button data-st="preview-role" data-value="${x}" aria-pressed="${state.previewRole===x}" class="${state.previewRole===x?'on':''}">${x}</button>`).join('')}</span></span></div><div class="st-layout">${sidebar()}<main class="st-main">${state.editor?roleEditor():panel()}</main></div></div>`}
  function roleEditor(){return compactRoleEditor();}
  function modal(){if(!state.modal)return'';const repair=repairModal();if(repair)return repair;if(state.modal.type==='invite')return `<div class="st-overlay"><section class="st-modal" role="dialog" aria-modal="true" aria-labelledby="stModalTitle"><header><span class="st-modal-symbol">${I('users')}</span><div><h2 id="stModalTitle">Invite team members</h2><p>Send one invite per email with the selected roles.</p></div><button class="st-icon-btn" data-st="close-modal" aria-label="Close">${I('x')}</button></header><div class="st-modal-body"><label>Email addresses<textarea data-st-field="invite-emails" placeholder="alex@company.com, priya@company.com"></textarea><small>Separate multiple email addresses with commas.</small></label><label>Roles<div class="st-check-list">${state.roles.map(r=>`<span><input type="checkbox" data-st-invite-role="${r.id}" ${r.id==='user'?'checked':''}><b>${E(r.name)}</b><small>${E(r.description)}</small></span>`).join('')}</div></label></div><footer><span>Invited people appear with an Invited status until they join.</span><button class="btn ghost sm" data-st="close-modal">Cancel</button><button class="btn primary sm" data-st="send-invites">Send invites</button></footer></section></div>`;if(state.modal.type==='assign') {const member=state.members.find(m=>m.id===state.modal.id);return `<div class="st-overlay"><section class="st-modal small" role="dialog" aria-modal="true" aria-labelledby="stModalTitle"><header><span class="st-modal-symbol">${I('settings')}</span><div><h2 id="stModalTitle">Assign roles</h2><p>${E(member.name)} · ${E(member.email)}</p></div><button class="st-icon-btn" data-st="close-modal">${I('x')}</button></header><div class="st-modal-body"><div class="st-check-list">${state.roles.map(r=>`<span><input type="checkbox" data-st-assign-role="${r.id}" ${member.roles.includes(r.name)?'checked':''}><b>${E(r.name)}</b><small>${E(r.kind)} role</small></span>`).join('')}</div></div><footer><span>${member.roles.length} role${member.roles.length===1?'':'s'} currently assigned</span><button class="btn ghost sm" data-st="close-modal">Cancel</button><button class="btn primary sm" data-st="save-assignment">Save</button></footer></section></div>`}if(state.modal.type==='exclusion')return `<div class="st-overlay"><section class="st-modal small" role="dialog" aria-modal="true"><header><span class="st-modal-symbol">${I('x')}</span><div><h2>Add exclusion</h2><p>Prevent a record from appearing in discovery or outreach.</p></div><button class="st-icon-btn" data-st="close-modal">${I('x')}</button></header><div class="st-modal-body"><label>Type<select data-st-field="exclusion-type">${['Domain','Account','Keyword'].map(x=>`<option>${x}</option>`).join('')}</select></label><label>Domain, account or keyword<input data-st-field="exclusion-value" placeholder="example.com"></label><label>Reason<input data-st-field="exclusion-reason" placeholder="Why this should be excluded"></label></div><footer><span>Applies across search, prospects and agent runs.</span><button class="btn ghost sm" data-st="close-modal">Cancel</button><button class="btn primary sm" data-st="save-exclusion">Add exclusion</button></footer></section></div>`;return''}
  let renderedSection='',renderedPreview='',renderedModal='',renderedPanel='',modalReturn=null;
  function draw(focus){
    const content=document.getElementById('content');if(!content)return;
    const previous=content.querySelector('.st-main'),section=state.section+(state.editor?':editor':'');
    const focused=document.activeElement;
    if(!renderedModal&&state.modal&&focused?.dataset.st)modalReturn={...focused.dataset};
    if(!previous||renderedPreview!==state.previewRole){content.innerHTML=shell();renderedPanel=state.editor?roleEditor():panel();}
    else {
      const html=state.editor?roleEditor():panel();
      if(renderedPanel!==html){const scroll=previous.scrollTop;previous.innerHTML=html;renderedPanel=html;previous.scrollTop=renderedSection===section?scroll:0;if(renderedSection!==section)window.SproutsMotion?.enterPane(previous);}
      content.querySelectorAll('[data-st="section"]').forEach(button=>button.classList.toggle('on',button.dataset.value===state.section));
    }
    renderedSection=section;renderedPreview=state.previewRole;
    const nextModal=modal();
    if(nextModal!==renderedModal)closeChoice();
    if(nextModal!==renderedModal){
      document.querySelectorAll('.st-overlay,.st-action-menu').forEach(el=>{if(nextModal||!window.SproutsMotion)el.remove();else window.SproutsMotion.leave(el);});
      if(nextModal)document.body.insertAdjacentHTML('beforeend',nextModal);
      else if(modalReturn){const target=[...content.querySelectorAll('[data-st]')].find(el=>Object.entries(modalReturn).every(([key,value])=>el.dataset[key]===value))||(state.section==='competitors'?content.querySelector('[data-st-input="competitor-search"], [data-st="add-competitor"]'):null);target?.focus({preventScroll:true});modalReturn=null;}
      renderedModal=nextModal;
      if(state.modal&&!focus)requestAnimationFrame(()=>document.querySelector('.st-action-menu:not(.sm-exiting) button,.st-overlay:not(.sm-exiting) .st-modal button,.st-overlay:not(.sm-exiting) .st-modal input')?.focus());
    }
    if(focus)requestAnimationFrame(()=>document.querySelector(focus)?.focus());
  }
  function toast(message){window.toast?window.toast(message):console.info(message)}
  function updateInput(e){if(e.target.dataset.stField==="invite-emails"){document.getElementById("stInviteWarnings").innerHTML=inviteWarnings(e.target.value);document.querySelector(".st-modal .st-error")?.remove();return}if(e.target.dataset.stInput==="choice-search"){choiceOptions(e.target.value);return}if(e.target.dataset.stInput==='competitor-search'){state.competitorQuery=e.target.value;draw('[data-st-input="competitor-search"]');document.querySelector('[data-st-input="competitor-search"]')?.setSelectionRange(e.target.value.length,e.target.value.length);return}if(e.target.dataset.stInput==='field-search'){state.fieldQuery=e.target.value;draw('[data-st-input="field-search"]');return}if(e.target.dataset.stInput==='field-search'){const q=e.target.value.toLowerCase();document.querySelectorAll('.st-table tbody tr').forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(q));return}if(e.target.dataset.stField==='role-name'&&state.editor){state.editor.name=e.target.value;if(!state.editor.id){state.editor.key=e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'');const keyInput=document.querySelector('.st-editor-details input:disabled');if(keyInput)keyInput.value=state.editor.key}}if(e.target.dataset.stField==='role-description'&&state.editor)state.editor.description=e.target.value;if(e.target.dataset.stInput==='editor-permission-search'){state.editorQuery=e.target.value;draw('[data-st-input="editor-permission-search"]');const input=document.querySelector('[data-st-input="editor-permission-search"]');input?.setSelectionRange(input.value.length,input.value.length);return}if(e.target.dataset.stInput==='nav-search'){const query=e.target.value.toLowerCase();document.querySelectorAll('.st-sidebar nav section').forEach(section=>{section.querySelectorAll('[data-st="section"]').forEach(b=>b.hidden=!b.textContent.toLowerCase().includes(query));section.hidden=![...section.querySelectorAll('[data-st="section"]')].some(b=>!b.hidden)});return}const key=e.target.dataset.stInput;if(key==='member-search'){state.memberQuery=e.target.value;draw('[data-st-input="member-search"]');const input=document.querySelector('[data-st-input="member-search"]');input?.setSelectionRange(input.value.length,input.value.length)}if(key==='role-search'){state.roleQuery=e.target.value;draw('[data-st-input="role-search"]');const input=document.querySelector('[data-st-input="role-search"]');input?.setSelectionRange(input.value.length,input.value.length)}if(key==='permission-search'){state.permissionQuery=e.target.value;draw('[data-st-input="permission-search"]');const input=document.querySelector('[data-st-input="permission-search"]');input?.setSelectionRange(input.value.length,input.value.length)}if(key==='exclusion-search'){state.exclusionQuery=e.target.value;draw('[data-st-input="exclusion-search"]');const input=document.querySelector('[data-st-input="exclusion-search"]');input?.setSelectionRange(input.value.length,input.value.length)}}
  function handle(e){const button=e.target.closest('[data-st]');if(!button)return;const action=button.dataset.st;if(action==='profile-preview-state'){if(window.SproutsProfile?.showPreview(button.dataset.value))draw('[data-st="profile-preview-state"][data-value="'+button.dataset.value+'"]');return}if(repairAction(action,button))return;if(action==='section'){if(button.dataset.value==='setup'){goModule('get-started');return;}state.section=button.dataset.value;state.editor=null;state.roleOpen=null;draw();return}if(action==='back'){window.goModule?window.goModule('discover'):history.back();return}if(action==='member-filter'){state.memberFilter=button.dataset.value;draw();return}if(action==='exclusion-filter'){state.exclusionType=button.dataset.value;draw();return}if(action==='toggle-role'){state.roleOpen=state.roleOpen===button.dataset.id?null:button.dataset.id;state.permissionQuery='';draw();return}if(action==='invite'){state.modal={type:'invite'};draw();return}if(action==='close-modal'){state.modal=null;draw();return}if(action==='member-actions'){state.modal={type:'assign',id:button.dataset.id};draw();return}if(action==='save-assignment'){const member=state.members.find(m=>m.id===state.modal.id);member.roles=[...document.querySelectorAll('[data-st-assign-role]:checked')].map(x=>state.roles.find(r=>r.id===x.dataset.stAssignRole).name);if(!member.roles.length)member.roles=['User'];state.modal=null;draw();toast('Roles updated.');return}if(action==='send-invites'){const emails=document.querySelector('[data-st-field="invite-emails"]')?.value.split(',').map(x=>x.trim()).filter(x=>/^\S+@\S+\.\S+$/.test(x))||[];if(!emails.length){toast('Enter at least one valid email address.');return}const roles=[...document.querySelectorAll('[data-st-invite-role]:checked')].map(x=>state.roles.find(r=>r.id===x.dataset.stInviteRole).name);emails.forEach((email,i)=>state.members.push({id:`invite-${Date.now()}-${i}`,name:email.split('@')[0].replace(/[._-]/g,' ').replace(/\b\w/g,c=>c.toUpperCase()),email,roles:roles.length?roles:['User'],status:'Invited',last:'Invite sent just now'}));state.modal=null;state.section='members';state.memberFilter='Invited';draw();toast(`${emails.length} invitation${emails.length===1?'':'s'} added to the prototype.`);return}if(action==='create-role'){state.editorQuery='';state.editor={name:'',description:'',selected:new Set()};draw('[data-st-field="role-name"]');return}if(action==='edit-role'){const role=state.roles.find(r=>r.id===button.dataset.id);state.editor={id:role.id,name:role.name,description:role.description,key:role.key,selected:new Set(role.permissions)};draw();return}if(action==='close-editor'){state.editor=null;draw();return}if(action==='save-role'){const name=document.querySelector('[data-st-field="role-name"]')?.value.trim();const description=document.querySelector('[data-st-field="role-description"]')?.value.trim();if(!name){toast('Give this role a display name.');return}if(state.editor.id){const role=state.roles.find(r=>r.id===state.editor.id);role.name=name;role.description=description||role.description;role.permissions=[...state.editor.selected]}else{const id=`role-${Date.now()}`;state.roles.push({id,name,key:name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''),description:description||'Custom workspace role.',kind:'Custom',status:'Active',tone:'violet',permissions:[...state.editor.selected]})}state.editor=null;state.section='roles';draw();toast('Custom role saved.');return}if(action==='select-group'){const group=permissionGroups.find(g=>g.name===button.dataset.group);group.permissions.forEach(p=>state.editor.selected.add(p.key));draw();return}if(action==='notice-toggle'){const n=state.notices.find(n=>n.id===button.dataset.id);n.channels[button.dataset.channel]=!n.channels[button.dataset.channel];draw();return}if(action==='add-exclusion'){state.modal={type:'exclusion'};draw();return}if(action==='save-exclusion'){const value=document.querySelector('[data-st-field="exclusion-value"]')?.value.trim();if(!value){toast('Enter a domain, account or keyword.');return}state.exclusions.unshift({id:`e-${Date.now()}`,type:document.querySelector('[data-st-field="exclusion-type"]').value,value,reason:document.querySelector('[data-st-field="exclusion-reason"]').value||'Manually excluded',owner:'Dharam Chauhan',date:'Just now'});state.modal=null;draw();toast('Exclusion added to the prototype.');return}if(action==='remove-exclusion'){state.modal={type:'confirm-exclusion',id:button.dataset.id};draw();return}if(action==='toast'){toast(button.dataset.message);return}}
  function toggleControl(e){const button=e.target.closest('[data-st="generic-switch"],[data-st="permission-toggle"]');if(!button)return;const on=!button.classList.contains('on');state.switches[button.getAttribute('aria-label')]=on;button.classList.toggle('on',on);button.setAttribute('aria-checked',String(on))}
  function change(e){if(e.target.dataset.stPermission){if(e.target.checked)state.editor.selected.add(e.target.dataset.stPermission);else state.editor.selected.delete(e.target.dataset.stPermission);document.querySelector('.st-editor-permission-head p').textContent=`${state.editor.selected.size} selected`}}
  document.addEventListener('keydown',e=>{if(!root())return;if(choiceAnchor){
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeChoice(true);return}
      const menu=document.querySelector('.st-choice-menu'),items=[...menu.querySelectorAll('[role="option"]')];
      if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const index=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:index<0?(e.key==='ArrowDown'?0:items.length-1):(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();return}
      if(e.key==='Enter'&&document.activeElement===menu.querySelector('input')){e.preventDefault();items[0]?.click();return}
      if(e.key==='Tab'){closeChoice(true);}else return;
    }if(e.key==='Enter'&&['competitor-add','competitor-edit'].includes(state.modal?.type)&&['competitor-name','competitor-domain'].includes(document.activeElement?.dataset.stField)){e.preventDefault();repairAction('save-competitor',{});return}if(e.key==='Escape'&&isActionMenu()){e.preventDefault();dismissActionMenu(true);return}if(e.key==='Escape'&&state.modal){e.preventDefault();state.modal=null;draw()}if(e.key==='Tab'&&state.modal&&!isActionMenu()){const items=[...document.querySelectorAll('.st-modal button,.st-modal input,.st-modal textarea,.st-modal select,.st-modal summary,.st-key-calendar button')].filter(x=>!x.disabled&&x.type!=='hidden'&&x.getClientRects().length);if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus()}}});

  function dialogFrame(title,body,footer='',headerIdentity=''){
    return '<div class="st-overlay"><section class="st-modal small" role="dialog" aria-modal="true" aria-labelledby="stModalTitle"><header>'+(headerIdentity||({Salesforce:"salesforce","Google Workspace":"google",Slack:"slack","Microsoft 365":"microsoft"}[title]?brandMark({Salesforce:"salesforce","Google Workspace":"google",Slack:"slack","Microsoft 365":"microsoft"}[title]):'<span class="st-modal-symbol">'+I(({'Add account':'building','Add contact':'user','Edit exclusion':'x','Import accounts':'building','Import contacts':'users','Invite team members':'users','Assign role':'roleShield','Edit account':'user','Edit profile':'edit','Edit billing address':'dollar','Edit user':'users','Deactivate user?':'users','Reactivate user?':'users','Remove exclusion?':'x','Edit API key':'code','API key history':'code','Regenerate API key?':'code','Create API key':'code','Revoke API key?':'code','SMTP / IMAP':'mail','DMARC record · getsprouts.ai':'mail'})[title]||'settings')+'</span>'))+'<div><h2 id="stModalTitle">'+E(title)+'</h2></div><button class="st-icon-btn" data-st="close-modal" aria-label="Close">'+I('x')+'</button></header><div class="st-modal-body">'+body+'</div><footer><button class="btn ghost sm" data-st="close-modal">Cancel</button>'+footer+'</footer></section></div>';
  }
  let menuAnchor=null,menuTrigger=null;
  const isActionMenu=()=>['member-menu','field-actions','exclusion-menu'].includes(state.modal?.type);
  function openActionMenu(button,modalState){
    menuTrigger={action:button.dataset.st,id:button.dataset.id,index:[...document.querySelectorAll('[data-st="'+button.dataset.st+'"]')].indexOf(button)};
    menuAnchor=button.getBoundingClientRect?.()||{right:240,bottom:120,top:88};
    state.modal=modalState;draw();
  }
  function actionMenu(label,items){
    const icons={'Edit':'edit','Edit field':'edit','Assign role':'roleShield','Assign roles':'roleShield','Deactivate':'eyeOff','Reactivate':'check','Delete field':'x','Remove exclusion':'x'};
    items=items.replace(/(<button\b[^>]*>)([^<]+)(<\/button>)/g,(match,open,text,close)=>open+I(icons[text]||'settings','ic sm')+'<span>'+text+'</span>'+close);
    const a=menuAnchor||{right:240,bottom:120,top:88};
    const left=Math.max(8,Math.min(a.right-192,(window.innerWidth||1200)-200));
    const top=a.bottom+132>(window.innerHeight||900)?Math.max(8,a.top-124):a.bottom+4;
    return '<div class="st-action-menu" role="menu" aria-label="'+E(label)+'" style="left:'+left+'px;top:'+top+'px">'+items.replaceAll('<button ','<button role="menuitem" ')+ '</div>';
  }
  function dismissActionMenu(restore=false){if(!isActionMenu())return;state.modal=null;draw();if(restore&&menuTrigger){const buttons=[...document.querySelectorAll('[data-st="'+menuTrigger.action+'"]')];(menuTrigger.id?buttons.find(b=>b.dataset.id===menuTrigger.id):buttons[menuTrigger.index])?.focus()}}
  document.addEventListener('pointerdown',e=>{if(isActionMenu()&&!e.target.closest('.st-action-menu'))dismissActionMenu()});
  document.addEventListener('scroll',e=>{if(isActionMenu()&&!e.target.closest?.('.st-action-menu'))dismissActionMenu()},true);
  window.addEventListener?.('resize',()=>dismissActionMenu());
  document.addEventListener('keydown',e=>{if(!isActionMenu())return;const items=[...document.querySelectorAll('.st-action-menu button')];if(e.key==='Escape'){e.preventDefault();dismissActionMenu(true)}else if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();const index=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus()}else if(e.key==='Tab'){dismissActionMenu(true)}});
  function repairModal(){const enrichment=enrichmentModal();if(enrichment)return enrichment;const exclusion=exclusionModal();if(exclusion)return exclusion;const field=fieldModal();if(field)return field;const team=teamModal();if(team)return team;const parity=parityModal();if(parity)return parity;
    if(['competitor-add','competitor-edit'].includes(state.modal?.type)){
      const edit=state.modal.type==='competitor-edit',item=edit?competitorAt(state.modal.kind,state.modal.index):{name:'',website:''};
      if(!item)return '';
      return dialogFrame(edit?'Edit competitor':'Add competitor','<div class="st-competitor-form"><label>Competitor name<input data-st-field="competitor-name" maxlength="80" autocomplete="off" placeholder="e.g. Demandbase" value="'+E(item.name)+'"></label><label>Website domain<input data-st-field="competitor-domain" maxlength="253" autocomplete="url" inputmode="url" placeholder="e.g. demandbase.com" value="'+E(item.website)+'"></label><p class="st-feedback">The website domain provides the company logo. Account-specific analysis remains separate.</p></div>', '<button class="btn primary sm" data-st="save-competitor">'+(edit?'Save changes':'Add competitor')+'</button>',competitorLogo(edit?item:{name:'Competitor',website:''}));
    }
    if(state.modal?.type==='competitor-delete'){
      const item=competitorAt(state.modal.kind,state.modal.index);if(!item)return '';
      return dialogFrame('Delete competitor?','<p class="st-feedback"><strong>'+E(item.name)+'</strong> will be removed from the workspace competitor list. Existing account analysis is not deleted.</p>','<button class="btn sm st-danger-btn" data-st="confirm-delete-competitor">Delete competitor</button>',competitorLogo(item));
    }
    if(state.modal?.type==='notification-dnd')return dialogFrame('Do Not Disturb','<p class="st-feedback">Pause Email and In-app notifications every day during these hours.</p><div class="st-dnd-fields"><label>From<input type="time" data-dnd="start" value="'+notificationPrefs.dnd.start+'"></label><label>Until<input type="time" data-dnd="end" value="'+notificationPrefs.dnd.end+'"></label></div><p class="st-feedback">Time zone: '+E((window.SproutsProfile?.get().timezone||'Asia/Kolkata'))+'. An end time before the start continues into the next day.</p>','<button class="btn primary sm" data-st="notification-save-schedule">Save schedule</button>');
    if(state.modal?.type==='role-users'){const role=state.roles.find(r=>r.id===state.modal.id),members=state.members.filter(m=>m.status!=='Deactivated'&&!m.roles.includes(role.name));return dialogFrame('Add users to '+role.name,'<p class="st-feedback">Adds this role without replacing existing roles.</p><div class="st-role-checks">'+members.map(m=>'<label class="st-role-check"><input type="checkbox" data-role-user="'+m.id+'"><span class="us-checkbox" aria-hidden="true">'+I('check')+'</span><span><strong>'+E(m.name)+'</strong><small>'+E(m.email)+'</small></span></label>').join('')+(!members.length?'<p class="st-feedback">All eligible users already have this role.</p>':'')+'</div>','<button class="btn primary sm" data-st="role-save-users" '+(!members.length?'disabled':'')+'>Add users</button>');}
    if(state.modal.type==='account-details')return dialogFrame('Edit account','<label>Organisation name<input data-st-field="workspace" maxlength="100" value="'+E(accountDetails.workspace)+'"></label><div class="st-form-field"><label for="stAccountPhone">Phone number</label><div class="st-phone-field">'+choiceField('country','account-country',countryFor(accountDetails.phoneCountry).id,'Country calling code')+'<input id="stAccountPhone" type="tel" inputmode="tel" autocomplete="tel-national" data-st-field="account-phone" maxlength="25" aria-label="Phone number" placeholder="Enter '+E(countryFor(accountDetails.phoneCountry).name)+' phone number" value="'+E(accountDetails.phone)+'"></div></div>','<button class="btn primary sm" data-st="save-account-details">Save changes</button>');
    if(state.modal.type==='billing-address')return dialogFrame('Edit billing address',''+billingFields.map(([key,label])=>'<label>'+E(label)+'<input data-st-field="billing-'+key+'" maxlength="200" value="'+E(accountDetails.billing[key]||'')+'"></label>').join(''),'<button class="btn primary sm" data-st="save-billing-address">Save changes</button>');
    const m=state.members.find(m=>m.id===state.modal.id);
    if(state.modal.type==='exclusion-menu')return actionMenu('Exclusion actions','<button data-st="remove-exclusion" data-id="'+E(state.modal.id)+'">Remove exclusion</button>');
    if(state.modal.type==='member-menu')return actionMenu('Actions for '+m.name,
      '<button class="btn ghost sm" data-st="edit-member">Edit</button><button class="btn ghost sm" data-st="assign-member">Assign role</button>'+
      ('<button class="btn ghost sm" data-st="confirm-member-status">'+(m.status==='Deactivated'?'Reactivate':'Deactivate')+'</button>'));
    if(state.modal.type==='edit-member')return dialogFrame('Edit user',
      '<label>First name<input data-st-field="first-name" value="'+E(m.name.split(' ')[0])+'"></label><label>Last name<input data-st-field="last-name" value="'+E(m.name.split(' ').slice(1).join(' '))+'"></label><div class="st-form-field"><span>Time zone</span>'+choiceField('timezone','timezone',m.timezone||'Asia/Kolkata','Time zone')+'</div><label>Language<span class="st-language-select"><select data-st-field="language"><option value="en">EN</option></select>'+I('chevD')+'</span></label>',
      '<button class="btn primary sm" data-st="save-member">Save</button>');
    if(state.modal.type==='confirm-member-status')return dialogFrame(m.status!=='Deactivated'?'Deactivate user?':'Reactivate user?',
      '<p class="st-feedback">'+E(m.name)+(m.status!=='Deactivated'?' will no longer have workspace access.':' will regain workspace access.')+'</p>',
      '<button class="btn primary sm" data-st="save-member-status">Confirm</button>');
    if(state.modal.type==='confirm-exclusion'){const item=state.exclusions.find(x=>x.id===state.modal.id);return dialogFrame('Remove exclusion?',
      '<p class="st-feedback">'+E(item.value)+' will no longer be excluded.</p>','<button class="btn primary sm" data-st="confirm-remove-exclusion">Remove</button>')}
    if(state.modal.type==='profile')return dialogFrame('Edit profile','<label>Name<input data-st-field="profile-name" value="'+E(state.members[0].name)+'"></label>','<button class="btn primary sm" data-st="save-profile">Save</button>');
    if(state.modal.type==='connector')return dialogFrame(state.modal.name,
      '<p class="st-feedback">Connection settings belong to the existing Connectors flow. This preview is not connected to your live workspace; no connection has been changed.</p>'+
      (state.modal.name==='Salesforce'?'<div class="st-setting-row"><strong>Sandbox mode</strong>'+switchControl(false,'Salesforce sandbox mode')+'</div>':''));
    return '';
  }
  function repairAction(action,button){
    if(action==='add-competitor'){
      if(!isAdmin())return true;
      state.modal={type:'competitor-add'};draw('[data-st-field="competitor-name"]');return true;
    }
    if(action==='edit-competitor'){
      if(!isAdmin())return true;
      const index=Number(button.dataset.index),kind=button.dataset.kind;
      if(!Number.isInteger(index)||!competitorAt(kind,index))return true;
      state.modal={type:'competitor-edit',kind,index};draw('[data-st-field="competitor-name"]');return true;
    }
    if(action==='save-competitor'){
      if(!isAdmin()||!['competitor-add','competitor-edit'].includes(state.modal?.type))return true;
      const input=document.querySelector('[data-st-field="competitor-name"]'),domainInput=document.querySelector('[data-st-field="competitor-domain"]');
      const name=input?.value.trim()||'',rawDomain=domainInput?.value.trim()||'',website=competitorDomain(rawDomain),edit=state.modal.type==='competitor-edit',kind=state.modal.kind,index=state.modal.index,previous=edit?competitorAt(kind,index):null;
      const error=edit&&!previous?'This competitor is no longer in the workspace list.':!name?'Enter a competitor name.':!rawDomain?'Enter a website domain so its logo can be shown.':!website?'Enter a valid public website domain.':workspaceCompetitors().some(item=>item.name.toLowerCase()===name.toLowerCase()&&(!edit||item.kind!==kind||item.index!==index))?'That competitor is already in the workspace list.':'';
      document.querySelector('.st-modal .st-error')?.remove();
      if(error){document.querySelector('.st-modal-body')?.insertAdjacentHTML('beforeend','<p class="st-error" role="alert">'+E(error)+'</p>');(!name||error.includes('already')?input:domainInput)?.focus();return true}
      let items=addedCompetitors();
      try{
        if(edit&&kind==='default'){const overrides=competitorOverrides();overrides[competitorDefaults[index].name]={name,website};localStorage.setItem(competitorOverrideStore,JSON.stringify(overrides))}
        else{if(edit)items[index]={...items[index],name,website};else items=[...items,{name,website}];localStorage.setItem(competitorStore,JSON.stringify(items))}
      }catch{document.querySelector('.st-modal-body')?.insertAdjacentHTML('beforeend','<p class="st-error" role="alert">Could not save this competitor locally.</p>');return true}
      if(typeof PAPER_AI!=='undefined'){
        PAPER_AI.addedCompetitors=items;
        if(previous&&PAPER_AI.selectedCompetitor===previous.name)PAPER_AI.selectedCompetitor=name;
      }
      state.modal=null;draw();
      const status=document.getElementById('stCompetitorStatus');if(status){status.textContent=`${name} ${edit?'updated in':'added to'} the workspace list.`;status.hidden=false}
      return true;
    }
    if(action==='delete-competitor'){
      if(!isAdmin())return true;
      const index=Number(button.dataset.index),kind=button.dataset.kind;
      if(!Number.isInteger(index)||!competitorAt(kind,index))return true;
      state.modal={type:'competitor-delete',kind,index};draw();return true;
    }
    if(action==='confirm-delete-competitor'){
      if(!isAdmin()||state.modal?.type!=='competitor-delete')return true;
      const {kind,index}=state.modal,item=competitorAt(kind,index);if(!item)return true;
      try{
        if(kind==='default'){const overrides=competitorOverrides();overrides[competitorDefaults[index].name]={...overrides[competitorDefaults[index].name],deleted:true};localStorage.setItem(competitorOverrideStore,JSON.stringify(overrides))}
        else{const items=addedCompetitors().filter((_,i)=>i!==index);localStorage.setItem(competitorStore,JSON.stringify(items));if(typeof PAPER_AI!=='undefined')PAPER_AI.addedCompetitors=items}
      }catch{document.querySelector('.st-modal-body')?.insertAdjacentHTML('beforeend','<p class="st-error" role="alert">Could not delete this competitor locally.</p>');return true}
      if(typeof PAPER_AI!=='undefined'&&PAPER_AI.selectedCompetitor===item.name)PAPER_AI.selectedCompetitor=workspaceCompetitors()[0]?.name||'';
      state.modal=null;draw();
      const status=document.getElementById('stCompetitorStatus');if(status){status.textContent=`${item.name} removed from the workspace list.`;status.hidden=false}
      return true;
    }
    if(keyAction(action,button))return true;
    if(enrichmentAction(action,button))return true;
    if(exclusionAction(action,button))return true;
    if(fieldAction(action,button))return true;
    if(notificationAction(action,button))return true;
    if(roleAction(action,button))return true;
    if(teamAction(action,button))return true;
    if(action==='open-choice'){openChoice(button);return true}
    if(action==='choose-value'&&choiceAnchor){
      const trigger=choiceAnchor,wrap=trigger.closest('.st-choice'),type=wrap.dataset.choiceType,value=button.dataset.value;
      wrap.querySelector('input').value=value;trigger.querySelector('span').textContent=choiceValue(type,value);if(type==='exclusion-reason')resetExclusionReview();
      trigger.setAttribute('aria-label',type==='key-env'?'Environment: '+value:type.startsWith('provider-')?'Selection: '+choiceValue(type,value):type==='exclusion-reason'?'Reason: '+value:type==='role'?'Role: '+choiceValue(type,value):type==='country'?'Country calling code: '+countryFor(value).name+' +'+countryFor(value).code:'Time zone: '+value);
      if(type==='country'){document.querySelector('[data-st-field="account-phone"]').placeholder='Enter '+countryFor(value).name+' phone number';}
      if(type==='role'&&state.modal?.id){document.getElementById('stRoleWarning').innerHTML=memberRoleWarning(state.members.find(m=>m.id===state.modal.id),value);}
      closeChoice(true);return true;
    }
    if(action==='edit-account'||action==='edit-billing-address'){if(!isAdmin())return true;state.modal={type:action==='edit-account'?'account-details':'billing-address'};draw();return true}
    if(action==='save-account-details'||action==='save-billing-address'){
      if(!isAdmin())return true;
      const get=key=>document.querySelector('[data-st-field="'+key+'"]').value.trim();
      let patch={};
      if(action==='save-account-details'){
        patch={workspace:get('workspace'),phone:get('account-phone'),phoneCountry:get('account-country')};
        let error=!patch.workspace?'Enter an organisation name.':'';
        if(patch.phone&&!/^[+()\d\s.-]{5,40}$/.test(patch.phone))error=error||'Enter a valid phone number, or leave it blank.';
        document.querySelector('.st-modal .st-error')?.remove();
        if(error){document.querySelector('.st-modal-body').insertAdjacentHTML('beforeend','<p class="st-error" role="alert">'+E(error)+'</p>');return true}
      }else patch.billing=Object.fromEntries(billingFields.map(([key])=>[key,get('billing-'+key)]));
      const previous=structuredClone(accountDetails);Object.assign(accountDetails,patch);if(!saveAccountDetails()){Object.assign(accountDetails,previous);return true}
      state.modal=null;draw();toast('Changes saved.');return true;
    }
    if(action==='notice-toggle'){
      const notice=state.notices.find(n=>n.id===button.dataset.id),channel=button.dataset.channel;
      const on=notice.channels[channel]=!notice.channels[channel];
      button.classList.toggle('on',on);button.setAttribute('aria-checked',String(on));renderedPanel=panel();return true;
    }
    if(action==='toggle-role'&&window.SproutsMotion){
      const id=button.dataset.id;state.roleOpen=state.roleOpen===id?null:id;state.permissionQuery='';
      document.querySelectorAll('.st-role-card').forEach(card=>{
        const trigger=card.querySelector('[data-st="toggle-role"]'),open=trigger.dataset.id===state.roleOpen;
        card.classList.toggle('open',open);trigger.setAttribute('aria-expanded',String(open));
        trigger.querySelector('.st-role-meta > svg:last-child')?.replaceWith(...(()=>{const t=document.createElement('template');t.innerHTML=I(open?'chevU':'chevD','ic xs');return t.content.childNodes})());
        const details=card.querySelector('.st-role-details');
        if(details&&!open){const h=details.getBoundingClientRect().height;details.inert=true;const a=window.SproutsMotion.animate(details,[{height:h+'px',opacity:1,overflow:'hidden'},{height:'0px',opacity:0,overflow:'hidden'}],180);if(a)a.finished.catch(()=>{}).finally(()=>details.remove());else details.remove();}
        if(open){if(details)details.remove();card.insertAdjacentHTML('beforeend',roleDetails(state.roles.find(r=>r.id===state.roleOpen)));const next=card.querySelector('.st-role-details');window.SproutsMotion.animate(next,[{height:'0px',overflow:'hidden',opacity:0},{height:next.getBoundingClientRect().height+'px',overflow:'hidden',opacity:1}],220);}
      });renderedPanel=panel();return true;
    }
    if(parityAction(action,button))return true;if(action==='move-provider'){const list=waterfalls[button.dataset.type],i=Number(button.dataset.index),j=i+Number(button.dataset.direction);if(j>=0&&j<list.length)[list[i],list[j]]=[list[j],list[i]];draw();return true}if(action==='reset-providers'){waterfalls[button.dataset.type]=structuredClone(defaultWaterfalls[button.dataset.type]);draw();return true}
    if(action==='member-actions'){openActionMenu(button,{type:'member-menu',id:button.dataset.id});return true}
    if(action==='edit-member'||action==='assign-member'||action==='confirm-member-status'){
      state.modal.type=action==='assign-member'?'assign':action;draw();return true;
    }
    if(action==='save-member'){
      const first=document.querySelector('[data-st-field="first-name"]').value.trim(),last=document.querySelector('[data-st-field="last-name"]').value.trim();
      if(!first){toast('Enter a first name.');return true}
      const m=state.members.find(m=>m.id===state.modal.id);m.name=[first,last].filter(Boolean).join(' ');m.timezone=document.querySelector('[data-st-field="timezone"]').value;state.modal=null;draw();return true;
    }
    if(action==='save-member-status'){const m=state.members.find(m=>m.id===state.modal.id);m.status=m.status==='Active'?'Deactivated':'Active';m.last=m.status==='Active'?'Reactivated just now':'Deactivated just now';state.modal=null;draw();return true}
    if(action==='confirm-remove-exclusion'){state.exclusions=state.exclusions.filter(x=>x.id!==state.modal.id);state.modal=null;draw();return true}
    if(action==='send-invites'){
      const raw=document.querySelector('[data-st-field="invite-emails"]').value.split(/[,;\n]/).map(x=>x.trim().toLowerCase()).filter(Boolean);
      const invalid=raw.filter(x=>!/^\S+@\S+\.\S+$/.test(x));
      const existing=raw.filter(x=>state.members.some(m=>m.email.toLowerCase()===x));
      const chosen=[...document.querySelectorAll('[data-st-invite-role]:checked')].map(x=>state.roles.find(r=>r.id===x.dataset.stInviteRole).name);
      let error=!raw.length?'Enter at least one email address.':invalid.length?'Correct these email addresses: '+invalid.join(', '):existing.length?'Already in this workspace: '+[...new Set(existing)].join(', '):!chosen.length?'Select at least one role.':'';
      document.querySelector('.st-error')?.remove();
      if(error){document.querySelector('[data-st-field="invite-emails"]').insertAdjacentHTML('afterend','<p class="st-error" role="alert">'+E(error)+'</p>');return true}
      [...new Set(raw)].forEach((email,i)=>state.members.push({id:'invite-'+Date.now()+'-'+i,name:email.split('@')[0],email,roles:[...chosen],status:'Invited',last:'Invite added just now'}));
      state.modal=null;state.memberFilter='Invited';draw();toast('Invitations added locally. No emails were sent.');return true;
    }
    if(action==='save-role'){
      const name=state.editor.name.trim(),description=state.editor.description.trim();
      if(!name||!state.editor.selected.size){toast('Enter a role name and select at least one permission.');return true}
      if(state.roles.some(r=>r.id!==state.editor.id&&r.name.toLowerCase()===name.toLowerCase())){toast('A role with this name already exists.');return true}
      let role=state.roles.find(r=>r.id===state.editor.id);
      if(role){const previous=role.name;state.members.forEach(m=>m.roles=m.roles.map(r=>r===previous?name:r))}
      else{role={id:'role-'+Date.now(),key:name.toLowerCase().replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,''),kind:'Custom',status:'Active',tone:'indigo'};state.roles.push(role)}
      Object.assign(role,{name,description,permissions:[...state.editor.selected]});state.editor=null;draw();toast('Role saved.');return true;
    }
    if(action==='edit-role'){const r=state.roles.find(r=>r.id===button.dataset.id);state.editorQuery='';state.editor={id:r.id,name:r.name,description:r.description,key:r.key,selected:new Set(r.permissions)};draw();return true}
    if(action==='save-assignment'&&!document.querySelector('[data-st-assign-role]:checked')){toast('Select at least one role.');return true}
    if(action==='select-group')return true; // Retired raw-key bulk action; group levels now own access.
    if(action==='edit-profile'){window.SproutsProfile.open();return true}
    if(action==='save-profile'){const name=document.querySelector('[data-st-field="profile-name"]').value.trim();if(!name){toast('Enter a name.');return true}state.members[0].name=name;state.modal=null;draw();return true}
    if(action==='connector'){state.modal={type:'connector',name:button.dataset.name};draw();return true}
    return false;
  }

  function parityModal(){
    const keyView=keyModal();if(keyView)return keyView;
    if(!state.modal)return '';
    if(state.modal.type==='field-actions')return actionMenu('Field actions',boundaryButton('Edit field')+boundaryButton('Delete field'));if(state.modal.type==='source-boundary')return dialogFrame(state.modal.name,'<p class="st-feedback">This action is a placeholder or requires a connected service in the reference. No live changes are made in this local preview.</p>');
    if(state.modal.type==='dns-record')return dialogFrame('DMARC record · getsprouts.ai','<p class="st-feedback">Reference instructions only. No DNS changes or verification are performed here.</p><dl class="st-detail-list"><div><dt>Host</dt><dd>_dmarc.getsprouts.ai</dd></div><div><dt>TXT value</dt><dd>v=DMARC1; p=none; rua=mailto:dmarc@getsprouts.ai</dd></div></dl>');
    if(state.modal.type==='create-key')return dialogFrame('Create API key','<p class="st-feedback">Creates a nonfunctional demonstration record only.</p><label>Name<input data-st-field="key-name" placeholder="billing-service"></label><fieldset><legend>Scopes</legend>'+[['search.read','Search & similar'],['entities.read','Entity lookups'],['usage.read','Usage & credits']].map(([value,label])=>'<label><input type="checkbox" data-key-scope="'+value+'"> '+label+'</label>').join('')+'</fieldset><label>Environment<select data-st-field="key-env"><option value="live">Live</option><option value="test">Test</option></select></label><label>Expires in (days)<input type="number" min="1" max="730" value="90" data-st-field="key-expiry"></label>','<button class="btn primary sm" data-st="save-key">Create demo key</button>');
    if(state.modal.type==='revoke-key')return dialogFrame('Revoke API key?','<p class="st-feedback">Remove '+E(keys[state.modal.index].name)+' from this local preview? No real credential will be revoked.</p>','<button class="btn primary sm" data-st="confirm-revoke-key">Revoke locally</button>');
    return '';
  }
  function parityAction(action,button){
    if(action==='mailbox-cap'){const row=mailboxRows[Number(button.dataset.index)],options=[15,20,30,40,50];row[7]=options[(options.indexOf(row[7])+1)%options.length];if(row[2]==='Sending')row[3]=row[3].split('/')[0].trim()+' / '+row[7];draw();toast(row[7]>30?'Above the reference safe cold range of 20–30. Adding a mailbox is safer.':'Daily cap changed locally.');return true}if(action==='meeting-cycle'){const key=button.dataset.key;meetingChoice[key]=((meetingChoice[key]||0)+1)%meetingOptions[key].length;draw();return true}if(action==='copy-meeting'){navigator.clipboard.writeText('https://sprouts.ai/meet/'+button.dataset.path).then(()=>toast('Reference link copied.'),()=>toast('Clipboard unavailable. Copy the displayed link.'));return true}if(action==='preview-role'){state.previewRole=button.dataset.value;state.section='account';state.modal=null;state.editor=null;draw();renderNav();return true}
    if(action==='section'&&!isAdmin()&&!['account','setup','members','notifications','api'].includes(button.dataset.value)){return true}
    if(!isAdmin()&&['invite','member-actions','create-role','create-key','revoke-key'].includes(action)){toast('Managed by admins in this preview.');return true}
    if(action==='exclusion-actions'){openActionMenu(button,{type:'exclusion-menu',id:button.dataset.id});return true}
    if(action==='field-actions'){openActionMenu(button,{type:'field-actions'});return true}if(action==='field-category'){state.fieldCategory=button.dataset.value;draw();return true}
    if(action==='dns-record'){state.modal={type:'dns-record'};draw();return true}if(action==='source-boundary'){state.modal={type:'source-boundary',name:button.dataset.name};draw();return true}
    if(action==='mailbox-status'||action==='seat-status'){const row=(action==='mailbox-status'?mailboxRows:seats)[Number(button.dataset.index)];row[2]=row[2]==='Paused'?'Sending':'Paused';draw();toast('Status changed locally. No sending service was changed.');return true}
    if(action==='create-key'){state.modal={type:'create-key'};draw();return true}
    if(action==='save-key'){
      const name=document.querySelector('[data-st-field="key-name"]').value.trim(),days=Number(document.querySelector('[data-st-field="key-expiry"]').value),scopes=[...document.querySelectorAll('[data-key-scope]:checked')].map(x=>x.dataset.keyScope);
      if(!name||!scopes.length||!Number.isInteger(days)||days<1||days>730){toast('Enter a name, choose a scope and set expiry between 1 and 730 days.');return true}
      if(keys.some(k=>k.name===name)){toast('Use a unique key name.');return true}
      keys.push({name,env:document.querySelector('[data-st-field="key-env"]').value,owner:state.members[0].name,created:'Just now',last:'Never',expires:days+' days from creation',scopes});state.modal=null;draw();toast('Demo record created. No usable secret was generated.');return true;
    }
    if(action==='revoke-key'){state.modal={type:'revoke-key',index:Number(button.dataset.index)};draw();return true}
    if(action==='confirm-revoke-key'){keys.splice(state.modal.index,1);state.modal=null;draw();return true}
    return false;
  }

  const api={isAdmin,render(){state.section='account';state.editor=null;state.modal=null;draw();document.addEventListener('click',toggleControl);document.addEventListener('click',handle);document.addEventListener('input',updateInput);document.addEventListener('change',change)},destroy(){document.removeEventListener('click',toggleControl);document.removeEventListener('click',handle);document.removeEventListener('input',updateInput);document.removeEventListener('change',change);document.querySelector('.st-overlay')?.remove();document.querySelector('.st-action-menu')?.remove();state.modal=null},resetView(){state.section='account';state.editor=null;state.modal=null;draw()}};
  api.openSection=(section,invite=false)=>{if(!navGroups.some(([,items])=>items.some(([id])=>id===section)))return;state.section=section;state.editor=null;state.modal=invite&&section==='members'&&isAdmin()?{type:'invite'}:null;draw();};
  api.updateProfile=p=>{const member=state.members.find(m=>m.id==='m1');if(member){member.name=p.name||'Your profile';member.timezone=p.timezone;member.avatar=p.avatar||'';member.initials=(p.firstName||p.email||'?')[0].toUpperCase();accountDetails.ownerName=p.name||'You';}};
  api.syncInviteAcceptance=invite=>{
    const email=String(invite?.email||'').trim().toLowerCase();if(!email)return false;
    let member=state.members.find(m=>m.email.toLowerCase()===email);
    if(member){if(member.status==='Active')return false;member.status='Active';member.last='Joined just now';}
    else{member={id:'accepted-'+Date.now()+'-'+state.members.length,name:invite.name||email.split('@')[0],email,roles:[invite.role||'User'],status:'Active',last:'Joined just now'};state.members.push(member);}
    persistTeam();if(root())draw();return true;
  };
  api.refresh=()=>draw();
  api.icon=I;
  api.navigationItem=navigationItem;
  window.SproutsSettings=api;
  const acceptedInvites=window.WorkspaceFlow?.getState?.();
  acceptedInvites?.accepted?.forEach(token=>{const invite=acceptedInvites.invites?.[token];if(invite)api.syncInviteAcceptance(invite);});
})();
