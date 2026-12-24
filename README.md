# Skyera Tech coming-soon site

Plain HTML, CSS and JavaScript. No build step: upload the files to any static host.

- `index.html` page content and the two bot drawings
- `style.css` styles
- `scenes.js` bot animation
- `script.js` contact form, WhatsApp button and speech bubble
- `assets/` logo, icons, font, link preview image, and both bot scenes as GIFs for social posts

## Turn on the contact form (once)

The form is delivered to nischal@skyeratech.com by [FormSubmit](https://formsubmit.co), which needs no account.
After the site is live, send one test message from it. FormSubmit emails an activation link to that inbox.
Click the link; later messages arrive as normal email. Until then the form tells visitors the message did not go through.

To change the email or WhatsApp number, search for them in `index.html` and `script.js`.

## Preview locally

    python3 -m http.server 8000

Then open http://localhost:8000. The form does not work when the file is opened directly from disk.

The link preview tags in `index.html` assume the site lives at https://www.skyeratech.com/.
