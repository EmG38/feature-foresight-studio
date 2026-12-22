# Feature Foresight Studio

i am building new feature to a current website disscuss with me before build anything

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f9b7122e-73aa-4113-9955-863990ba0916).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Design rules

- **Buttons never disappear.** When there is nothing to act on, keep the button where it is, disabled, with a short reason in its tooltip ("No suggested applicants left"). Use `ActionButton` or `WhyOff` from `src/components/ui/why-off.tsx`; menu items take the same reason in `off`.
- **One name per action, everywhere.** Accept (Pending, and bringing someone back from Rejected), Reactivate (Removed back to Joined), Edit reason, Reject, Assign (Joined: giving crew a zone, also an AI suggestion), Move zone, Unassign, Remove, Reshuffle, Create zone, Reject by score, Add/Edit tag, Delete tag. Never "Confirm" or "Approve" for accepting people.
- **Events.** Edit Event (the button on the event banner) is 3 steps: Basic Info, Roles & Shifts, Zones & Requirements, at `/events/edit`. Create event keeps its 5 steps at `/events/new`. Every zone needs at least one role; the Zones tab, Edit event and Create event share one zone card.
- **AI matching weights are super admin only**, under System Settings.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
