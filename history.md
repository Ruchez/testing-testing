# Muncheez Project History & Activity Log

This file tracks every change, update, experiment, failure, and working solution during the development of the Muncheez backend and system migration.

---

## [2026-06-01] Session Initialization: Custom Backend Strategy

### Prompt / Request:
> "lets make a new supabase, at the same time, documenting in our scaling roadmap, every singe detail change we make, orin a new md files, we need to log every detail changed. histry.md every chamge we make, every update, every failure, and every working. incunding the prompts we make togeher, should be logged, just to keep trck. understood?
> 
> and we start here,create a new folder, where we will work on a custom backend, our own unique back end, in that foler, that is the auth, the handilng of users, etc etc. basically, but it should not be connected to our intial system for now, we will stick to supabase, but i dont want u to wokr on supabase rightnow, lets leave everything else untouched, but in tht foler i want us to talk about our custom backend"

---

## [2026-06-01] Architecture Planning: High-Scale & Strict Session Control

### Prompt / Request:
> "we ned a really strong backend, and you have intially todl me to use supabase, but as mucha s that would be, i feel like we wouldtnt be the best app, and as a start up, i am not looking for simple or basic, i am already competing with glovo and other elite companies, am i wrong to say that supabase and other already in place systems is the wrong directin to take? feel free to criticize me. i dont mind the criticizims but if i am correct, please tell me...
> 
> Now as you tell me tht, lets build a plan for our backend as well, we woud need secure auth systems, log in, sign up, forget password reset password, for our clients, who are, the suers, tha\ts the customer, the merchants,, the riders, and the admind, but remember, they cant mix.meach works individually but together, or somehow. how does glovo work? we can approach that. such that, the system isnt corrupted, as no one can be logged in twice on the smae place. lso we would need a way t handle to store our product and retreive them etc etc, how to add them, delete them, upload images, change, edit, etc etcetc.. there is so much to consider here as it is a big application and since you already know how govo works and other similar apps and you can already see how our foront end loos, you can make a really detailed planned, especially making sure that our front end sings with the backendd in detail. our front end is very etailed, eery tiny button, every tiny little thing should be considered when making this plan, as eveyrrthing need to be functional. Do you understand?"

### Actions Taken:
1. **Created Activity Log:** Created `history.md` to track all progress, prompts, successes, and failures.
2. **Planned Custom Backend Folder Structure:** Designed the workspace for the custom backend (`custom-backend/`).
3. **Created Custom Backend Blueprint:** Initialized [custom-backend/README.md](file:///c:/Users/ADMIN/Desktop/destop%20files/K/custom-backend/README.md).
4. **Drafted Custom Architecture Plan:** Generated [custom-backend/architecture_plan.md](file:///c:/Users/ADMIN/Desktop/destop%20files/K/custom-backend/architecture_plan.md) mapping out database schemas for authentication, role isolation, prevention of multiple concurrent logins using Redis session management, product/catalog management APIs, and a comprehensive mapping linking our frontend files (e.g. `Login.tsx`, `PartnerLogin.tsx`, `Onboarding.tsx`, `Dashboard.tsx`, etc.) to backend actions.

---

## [2026-06-13] Socials Design: Instagram Poster Setup

### Prompt / Request:
> "i need you to create a folder called socials in this directory.. the from there, i want us to design a post to post on instagram, either as an image of video. I think we can start with an mage, or rather poster, using html and css. are you ready? give me a plan to follow"

### Actions Taken:
1. **Created Socials Directory & Plan:** Initialized the [socials/plan.md](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/plan.md) specifying a 1080x1080px design layout, modern gradient/glassmorphic aesthetic choices, folder structures, and high-level steps for building the Instagram poster.
2. **Designed Minimalist Instagram Poster:** Created [socials/instagram_post_1.html](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/instagram_post_1.html) containing an Apple-style minimalist 1080x1080px square card layout. It incorporates Muncheez custom brand colors (`zemoOrange: #F9A825`, `zemoCyan: #00BCD4`, `zemoBlue: #0277BD`, `zemoYellow: #FACC15`) as subtle glows, accents, and branding highlights, with typography styling matching the existing web layout.
3. **Refined Poster Narrative & Brand Icons:** Updated the poster's copy to feature an introductory narrative storytelling focus (*"It starts with a craving. And ends with a moment..."*), simplified the "Launching Soon" badge styling, and replaced placeholder store symbols with authentic SVG paths for the Apple App Store and Google Play Store logos.
4. **Shortened Messaging:** Condenses the narrative introduction into a simpler and punchier tagline: *"We reimagined food delivery to make it simple. No phone calls. No confusion. Just your favorite local flavors, delivered seamlessly."*
5. **Witty Narrator Focus:** Pivoted to a highly relatable and unique emotional angle: *"Hungry, not chatty. Ordering dinner shouldn't feel like a customer support call..."* focusing on eliminating phone call fatigue for delivery.
6. **Apple Event Launch Style Poster:** Researched Apple's product marketing/typography framework (whitespace structure, high weight contrast, clear outcome focus) and created a new file [socials/instagram_post_2.html](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/instagram_post_2.html). Following user feedback, the layout was updated to a standard A4 portrait dimension and then subsequently reverted to the 1080x1080px Instagram square layout with optimized scaling (100px text size, tighter padding, and adjusted margins) so that all elements can be easily screenshotted in one go. The background is pure black (`#000000`) without gradients, featuring a blue logo dot (`#0277BD`) and an orange period (`#F9A825`) to match branding colors perfectly.
7. **Apple Concept Posters (Designs 3, 4, & 5):** Developed three additional custom, pure-white Apple-style minimalist concepts in 1080x1080px square with full autonomy:
   * **[Design 3: Typographic Contrast](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/instagram_post_3.html)** - Features pure-white background, SF Pro system fonts, and stark weight/size contrast (*"Less calls. More flavor."*).
   * **[Design 4: Feature Stack Breakdown](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/instagram_post_4.html)** - Highlights the iconic "Rule of Three" stacked list style with step-down color weights (*"No calls. No markups. No friction."*).
   * **[Design 5: Aspirational Outcome Statement](file:///c:/Users/ADMIN/Desktop/destop%20files/K/socials/instagram_post_5.html)** - Focuses on a clever, witty tagline (*"Your favorite food. Minus the conversation."*) using clean brand colors.













