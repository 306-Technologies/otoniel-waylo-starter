---
"@waylo-commerce/company": patch
---

Store cart routes can return the cart's company id and name (`fields=+company.id,+company.name`). Other company fields stay hidden, since anyone holding a cart id can read the cart.
