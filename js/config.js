// Settings for the page. The invitation text itself is in index.html.
//
// Anything still starting with "[NEEDS INPUT" makes a red "Utkast" banner show
// at the top of the page, so a half-finished page can't go out unnoticed.
window.SLAKTFEST = {
  // The Google Apps Script web app that writes answers to the Google Sheet.
  // It is the URL ending in /exec that you get when you deploy the script
  // (see README.md, "Collecting the answers").
  endpoint: "https://script.google.com/macros/s/AKfycbx_IdZZb-1Ag0BO3hvF9QH2tMdAPFFpvQJeEKyQUtsEEglgPnMH_JF5RGpAfiMa7lrVuA/exec",

  // Shown to guests who need help, and used for the "send as email instead"
  // fallback if the form can't reach the sheet.
  contactEmail: "[NEEDS INPUT: contact email]",

  // Optional. For example "Svara senast den 31 mars 2027." Leave "" to hide.
  replyBy: "[NEEDS INPUT: last reply date]",

  // Shown in small print at the bottom of the page. Leave "" to hide.
  privacy: "Uppgifterna du lämnar används bara av arrangörsgruppen för att planera släktfesten.",
};
