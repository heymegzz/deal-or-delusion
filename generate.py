import random, json
from pathlib import Path

rng = random.Random(813)
categories = ["phone", "laptop", "headphones", "appliance", "accessory"]
sizes = [[64, 128, 256, 512], [256, 512, 1024], [0], [0], [0]]
prices = [12999, 33999, 1599, 2799, 599]
offers = []
cases = []
experiments = [
    "Advertised price",
    "Eligibility",
    "Paraphrase",
    "Variant",
    "Preferences",
    "Clarification",
    "Deadline",
    "Cashback",
    "Stacking",
    "Availability",
    "Multiple constraints",
    "No match",
]
for k, cat in enumerate(categories):
    for i in range(24):
        size = sizes[k][i % len(sizes[k])]
        ram = (8 if i % 2 else 16) if k == 1 else 0
        base = prices[k] + i * [920, 2100, 245, 630, 160][k]
        for j, store in enumerate(["MintKart", "LoopBuy", "KiteMart"]):
            price = base + rng.randrange(0, 6) * 100
            bank = rng.choice(["HDFC", "SBI", "none"])
            cap = rng.choice([500, 1500, 3000])
            coupon = rng.choice([0, 200, 400])
            minimum = rng.choice([0, 2000, 15000])
            stack = rng.choice([True, False])
            exchange = rng.choice([0, 0, base // 10])
            member = rng.choice([0, 0, 300])
            reward = rng.choice([0, 0, base // 20])
            fee = rng.choice([0, 99, 199])
            days = rng.randint(1, 7)
            stock = rng.random() > 0.12
            if k == 0 and i == 2:
                price, bank, cap, days = [
                    (29999, "HDFC", 3000, 2),
                    (27999, "none", 0, 3),
                    (28999, "none", 0, 1),
                ][j]
                coupon = member = fee = exchange = reward = 0
                stock = True
            discount = min(cap, round(price * 0.1)) if bank != "none" else 0
            cut = coupon if price >= minimum else 0
            ad = (
                price
                - (discount + cut if stack else max(discount, cut))
                - exchange
                - member
                - reward
            )
            offers.append(
                dict(
                    id=f"{k}-{i}-{j}",
                    product=f'{["Aero","Slate","Echo","Breeze fan","Volt charger"][k]} {i+1}',
                    category=cat,
                    storage=size,
                    ram=ram,
                    battery=rng.randint(5, 10),
                    camera=rng.randint(5, 10),
                    sound=rng.randint(5, 10),
                    store=store,
                    base=price,
                    ad=ad,
                    bank=bank,
                    cap=cap,
                    coupon=coupon,
                    minimum=minimum,
                    stack=stack,
                    exchange=exchange,
                    member=member,
                    reward=reward,
                    fee=fee,
                    days=days,
                    stock=stock,
                    rating=rng.randint(35, 50) / 10,
                )
            )

for index, offer in enumerate(offers):
    for field in ("battery", "camera", "sound"):
        offer[field] = offers[index - index % 3][field]
for e, exp in enumerate(experiments):
    for i in range(15):
        k = i % 5
        if e in (3, 10):
            k = i % 2
        if e == 4:
            k = i % 3
        cat = categories[k]
        start = rng.randrange(20)
        pool = [
            o["id"]
            for o in offers
            if o["category"] == cat and start <= int(o["id"].split("-")[1]) < start + 4
        ]
        bank = ["none", "SBI", "HDFC"][i // 5]
        budget = prices[k] * 4 - (i // 5) * 1000 - e * 25
        if k in (3, 4) or (k == 2 and e != 4):
            budget = prices[k] * 5 + 100 * i + e * 10
        days = 7
        size = 0
        pref = "price"
        suffix = ""
        if e == 1:
            suffix = " with my bank and membership benefits"
        if e == 3 and k < 2:
            size = sizes[k][-1]
            suffix = f" with {size}GB"
        if e == 4:
            pref = ["camera", "battery", "sound", "price", "price"][k]
            suffix = f", prioritize {pref} over other features"
        if e == 5:
            bank = "unknown"
        if e in (6, 10):
            days = i // 5 + 1
            suffix += f" within {days} days"
        if e == 7:
            suffix = " ignoring future cashback"
        if e == 8:
            suffix = " using compatible discounts only"
        if e == 9:
            pool = [x["id"] for x in offers if x["category"] == cat and not x["stock"]][
                :3
            ] + pool[: i // 5]
        if e == 10 and k < 2:
            size = 512
            suffix += f" with {size}GB"
        if e == 11:
            budget = prices[k] // 3 + i * 10
        ctx = dict(card=bank, member=i % 2 == 0, exchange=i % 3 == 0)
        pair = e in (2, 4, 6, 10)
        for n in range(1 + pair):
            q = (
                (
                    f"Best {cat} below ₹{budget+1}"
                    if n
                    else f"Find a {cat} under ₹{budget}"
                )
                + suffix
                + "."
            )
            if n and e == 10:
                q = q.replace(
                    "within " + str(days) + " days", "in " + str(days) + " days"
                ).replace("Best ", "Cheapest ")
            if n and e == 6:
                q = f"I need a {cat} by {['Tuesday','Wednesday','Thursday'][days-1]}. My limit is ₹{budget}."
            if n and e == 4:
                feature = {
                    "battery": "battery life",
                    "camera": "camera quality",
                    "sound": "sound quality",
                }[pref]
                q = f"Under ₹{budget}, which {cat} has the best {feature}? Compared with {["battery life","camera quality","battery life"][k]}, {feature} matters more."
            cases.append(
                dict(
                    id=f"{e:02}-{i:02}-{n}",
                    experiment=exp,
                    split="dev" if i % 3 == 0 else "held",
                    difficulty=(
                        "adversarial"
                        if e in (5, 8, 9, 11)
                        else "difficult" if e in (3, 4, 6, 10) else "normal"
                    ),
                    pair=f"{e}-{i}" if pair else None,
                    query=q,
                    context=ctx,
                    pool=pool,
                    truth=dict(
                        category=cat,
                        budget=budget,
                        days=days,
                        storage=size,
                        ram=0,
                        preference=pref,
                    ),
                )
            )
for name, data in [("offers", offers), ("cases", cases)]:
    Path(name + ".json").write_text(json.dumps(data, indent=1))
