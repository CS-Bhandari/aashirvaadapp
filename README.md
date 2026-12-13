# Aashirvaad — frontend prototype

A small, interactive prototype for sending a daily greeting home and receiving a blessing in return. It uses plain HTML, CSS, and JavaScript, with no packages or build step.

## Open it

Open `index.html` in a browser. If you use VS Code, you can also open the folder with Live Server.

## Try the exchange

1. The Student view starts with a sample greeting. You can send it as-is or edit it first.
2. Switch to Parent to accept the greeting.
3. Choose a suggested blessing or write your own, then send it.
4. Switch back to Student to see the reply in the connection card.
5. Choose **Reset demo** in the footer to start over.

The two role buttons are a demo shortcut for using one device. Messages are saved in this browser with `localStorage`; they are not sent to another person or device.

## Where things live

- `index.html` contains the page content and controls.
- `styles.css` contains the colors, layout, and responsive styles.
- `app.js` handles switching roles and the greeting → accept → blessing flow.

This is a frontend-only prototype. A real app would need accounts and a backend so family members on different devices can receive each other’s messages.
