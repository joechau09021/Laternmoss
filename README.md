# North Gate

A first-person 3D toll window. The lane, booth, and light are built for this game. Sedan, van, truck, and cone models are Kenney’s Car Kit (CC0). Drivers are chibi characters with pixel faces. Cars keep pulling up. You take the cash from the driver’s hand and keep the fee only when it matches the board.

| Vehicle | Fee |
| --- | --- |
| Bike | $8 |
| Car | $15 |
| Van | $22 |
| Truck | $40 |

Exact money is accepted. An overpay is change: the fee stays, the extra goes back. A short stack is sent back. A wrong call returns the money and counts as a miss. The line does not end.

Take is E, Accept is A, Change is C, Send back is R. Clicking the picture takes the stack. Moving the mouse looks around the booth; the view starts on the driver’s side of the car.

## Run it

Node 18 or later.

```sh
npm install
npm test
npm run dev
```

The dev server listens on port 4747. `npm run build` writes the static site to `dist/`.
