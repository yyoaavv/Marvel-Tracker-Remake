/* data.js: The title database (every movie and show, with release dates) and lookups by id, title and season. */

let showNonCanon = false;

// Data mapping: c = Chronological order, pc = Post credit scenes, dd = Doomsday Prep
// Ordered by priority: Main MCU -> Connected Sagas -> Televison -> Standalones/One-Shots at the bottom
const db = [
    { category: "The Infinity Saga - Phase 1", color: "#f1c40f", excludeProgress: false, items: [
        {id: 875, title: "Iron Man (2008)", rel: "2008-05", r: 126, c: 3, pc: 1}, 
        {id: 544, title: "The Incredible Hulk (2008)", rel: "2008-06", r: 112, c: 5, pc: 1}, 
        {id: 678, title: "Iron Man 2 (2010)", rel: "2010-05", r: 124, c: 4, pc: 1}, 
        {id: 935, title: "Thor (2011)", rel: "2011-05", r: 114, c: 6, pc: 1}, 
        {id: 784, title: "Captain America: The First Avenger (2011)", rel: "2011-07", r: 124, c: 1, pc: 1, dd: true}, 
        {id: 579, title: "The Avengers (2012)", rel: "2012-05", r: 143, c: 7, pc: 2, dd: true}
    ] },
    { category: "The Infinity Saga - Phase 2", color: "#e67e22", excludeProgress: false, items: [
        {id: 264, title: "Iron Man 3 (2013)", rel: "2013-05", r: 130, c: 8, pc: 1}, 
        {id: 529, title: "Thor: The Dark World (2013)", rel: "2013-11", r: 112, c: 9, pc: 2}, 
        {id: 744, title: "Captain America: The Winter Soldier (2014)", rel: "2014-04", r: 136, c: 10, pc: 2}, 
        {id: 487, title: "Guardians of the Galaxy (2014)", rel: "2014-08", r: 121, c: 11, pc: 2}, 
        {id: 956, title: "Avengers: Age of Ultron (2015)", rel: "2015-05", r: 141, c: 12, pc: 2}, 
        {id: 766, title: "Ant-Man (2015)", rel: "2015-07", r: 117, c: 13, pc: 2}
    ] },
    { category: "The Infinity Saga - Phase 3", color: "#e74c3c", excludeProgress: false, items: [
        {id: 748, title: "Captain America: Civil War (2016)", rel: "2016-05", r: 147, c: 14, pc: 2}, 
        {id: 869, title: "Doctor Strange (2016)", rel: "2016-11", r: 115, c: 17, pc: 2}, 
        {id: 896, title: "Guardians of the Galaxy Vol. 2 (2017)", rel: "2017-05", r: 136, c: 11.5, pc: 5}, 
        {id: 536, title: "Spider-Man: Homecoming (2017)", rel: "2017-07", r: 133, c: 16, pc: 2}, 
        {id: 118, title: "Thor: Ragnarok (2017)", rel: "2017-11", r: 130, c: 18, pc: 2}, 
        {id: 333, title: "Black Panther (2018)", rel: "2018-02", r: 134, c: 15, pc: 2}, 
        {id: 965, title: "Avengers: Infinity War (2018)", rel: "2018-04", r: 149, c: 19, pc: 1, dd: true}, 
        {id: 852, title: "Ant-Man and the Wasp (2018)", rel: "2018-07", r: 118, c: 20, pc: 2}, 
        {id: 726, title: "Captain Marvel (2019)", rel: "2019-03", r: 123, c: 2, pc: 2}, 
        {id: 949, title: "Avengers: Endgame (2019)", rel: "2019-04", r: 181, c: 21, pc: 0, dd: true}, 
        {id: 313, title: "Spider-Man: Far From Home (2019)", rel: "2019-07", r: 129, c: 22, pc: 2}
    ] },
    { category: "The Multiverse Saga - Phase 4", color: "#9b59b6", excludeProgress: false, items: [
        {id: 212, title: "WandaVision", rel: "2021-01", episodes: 9, r: 350, c: 23, pc: 2}, 
        {id: 588, title: "The Falcon and the Winter Soldier", rel: "2021-03", episodes: 6, r: 270, c: 24, pc: 1}, 
        {id: 966, title: "Loki - Season 1", rel: "2021-06", episodes: 6, r: 280, c: 21.5, pc: 1, dd: true}, 
        {id: 595, title: "Black Widow (2021)", rel: "2021-07", r: 134, c: 14.5, pc: 1}, 
        {id: 460, title: "What If...? - Season 1", rel: "2021-08", episodes: 9, r: 300, c: 21.6, pc: 1}, 
        {id: 255, title: "Shang-Chi and the Legend of the Ten Rings (2021)", rel: "2021-09", r: 132, c: 25, pc: 2, dd: true}, 
        {id: 140, title: "Eternals (2021)", rel: "2021-11", r: 156, c: 26, pc: 2}, 
        {id: 326, title: "Hawkeye", rel: "2021-11", episodes: 6, r: 270, c: 29, pc: 1}, 
        {id: 655, title: "Spider-Man: No Way Home (2021)", rel: "2021-12", r: 148, c: 27, pc: 2, dd: true}, 
        {id: 447, title: "Moon Knight", rel: "2022-03", episodes: 6, r: 280, c: 30, pc: 1}, 
        {id: 155, title: "Doctor Strange in the Multiverse of Madness (2022)", rel: "2022-05", r: 126, c: 28, pc: 2, dd: true}, 
        {id: 564, title: "Ms. Marvel", rel: "2022-06", episodes: 6, r: 280, c: 31, pc: 1}, 
        {id: 632, title: "Thor: Love and Thunder (2022)", rel: "2022-07", r: 119, c: 32, pc: 2}, 
        {id: 952, title: "I Am Groot - Season 1", rel: "2022-08", episodes: 5, r: 20, c: 11.6}, 
        {id: 947, title: "She-Hulk: Attorney at Law", rel: "2022-08", episodes: 9, r: 310, c: 33, pc: 1}, 
        {id: 603, title: "Werewolf by Night (2022)", rel: "2022-10", r: 53, c: 34}, 
        {id: 415, title: "Black Panther: Wakanda Forever (2022)", rel: "2022-11", r: 161, c: 35, pc: 1, dd: true}, 
        {id: 895, title: "The Guardians of the Galaxy Holiday Special (2022)", rel: "2022-11", r: 42, c: 36, pc: 1}
    ] },
    { category: "The Multiverse Saga - Phase 5", color: "#8e44ad", excludeProgress: false, items: [
        {id: 514, title: "Ant-Man and the Wasp: Quantumania (2023)", rel: "2023-02", r: 125, c: 37, pc: 2}, 
        {id: 781, title: "Guardians of the Galaxy Vol. 3 (2023)", rel: "2023-05", r: 150, c: 38, pc: 2}, 
        {id: 314, title: "Secret Invasion", rel: "2023-06", episodes: 6, r: 220, c: 39}, 
        {id: 546, title: "Loki - Season 2", rel: "2023-10", episodes: 6, r: 280, c: 39.1, dd: true}, 
        {id: 878, title: "The Marvels (2023)", rel: "2023-11", r: 105, c: 40, pc: 1}, 
        {id: 812, title: "What If...? - Season 2", rel: "2023-12", episodes: 9, r: 300, c: 41}, 
        {id: 958, title: "Echo", rel: "2024-01", episodes: 5, r: 220, c: 42}, 
        {id: 702, title: "Deadpool & Wolverine (2024)", rel: "2024-07", r: 127, c: 43, pc: 1, dd: true}, 
        {id: 569, title: "Agatha All Along", rel: "2024-09", episodes: 9, r: 350, c: 44}, 
        {id: 866, title: "What If...? - Season 3", rel: "2024-12", episodes: 8, r: 300, c: 45}, 
        {id: 689, title: "Your Friendly Neighborhood Spider-Man", rel: "2025-01", episodes: 10, r: 300, c: 46}, 
        {id: 519, title: "Captain America: Brave New World (2025)", rel: "2025-02", r: 135, c: 47, dd: true}, 
        {id: 783, title: "Daredevil: Born Again", rel: "2025-03", episodes: 9, r: 400, c: 48}, 
        {id: 684, title: "Thunderbolts* (2025)", rel: "2025-05", r: 130, c: 49, dd: true}, 
        {id: 565, title: "Ironheart", rel: "2025-06", episodes: 6, r: 300, c: 50},
        {id: 585, title: "I Am Groot - Season 2", rel: "2023-09", episodes: 5, r: 20, c: 11.7}
    ] },
    { category: "The Multiverse Saga - Phase 6", color: "#2ecc71", excludeProgress: false, items: [
        {id: 945, title: "The Fantastic Four: First Steps (2025)", rel: "2025-07", r: 130, c: 51, dd: true}, 
        {id: 559, title: "Eyes of Wakanda (2025)", rel: "2025-08", episodes: 4, r: 200, c: 51.1},
        {id: 172, title: "Marvel Zombies (2025)", rel: "2025-09", episodes: 4, r: 200, c: 51.2},
        {id: 357, title: "Wonder Man (2026)", rel: "2026-01", episodes: 10, r: 300, c: 51.3},
        {id: 774, title: "Daredevil: Born Again - Season 2", rel: "2026-03", episodes: 9, r: 400, c: 51.31},
        {id: 586, title: "The Punisher: One Last Kill (2026)", rel: "2026-05", r: 50, c: 51.32},
        {id: 238, title: "Your Friendly Neighborhood Spider-Man - Season 2", rel: "2027-01-13", episodes: 10, r: 300, c: 51.33, upcoming: true},
        {id: 161, title: "Spider-Man: Brand New Day (2026)", rel: "2026-07", r: 135, c: 51.34},
        {id: 804, title: "Avengers: Endgame Encore (2026)", rel: "2026-09-25", r: 185, c: 51.35, pc: 4, dd: true, upcoming: true},
        {id: 803, title: "VisionQuest (2026)", rel: "2026-10-13", episodes: 6, r: 300, c: 51.4, upcoming: true},
        {id: 213, title: "Avengers: Doomsday (2026)", rel: "2026-12-18", r: 150, c: 52, upcoming: true}, 
        {id: 312, title: "Daredevil: Born Again - Season 3", rel: "2027-03", episodes: 9, r: 400, c: 52.1, upcoming: true},
        {id: 942, title: "Avengers: Secret Wars (2027)", rel: "2027-12-17", r: 160, c: 53, upcoming: true}
    ] },
    { category: "Marvel One-Shots", color: "#3498db", excludeProgress: false, items: [
        {id: 203, title: "The Consultant (2011)", rel: "2011-09", r: 4, c: 4.1}, 
        {id: 205, title: "A Funny Thing Happened on the Way to Thor's Hammer (2011)", rel: "2011-10", r: 4, c: 4.2}, 
        {id: 420, title: "Item 47 (2012)", rel: "2012-09", r: 12, c: 7.1}, 
        {id: 211, title: "Agent Carter (2013)", rel: "2013-09", r: 15, c: 1.1}, 
        {id: 574, title: "All Hail the King (2014)", rel: "2014-02", r: 14, c: 8.1},
        {id: 375, title: "Team Thor (2016)", rel: "2016-08", r: 5, c: 14.1},
        {id: 773, title: "Team Thor: Part 2 (2017)", rel: "2017-02", r: 5, c: 14.2},
        {id: 641, title: "Team Darryl (2018)", rel: "2018-02", r: 5, c: 18.1}
    ] },
    { category: "The Defenders Saga", color: "#c0392b", excludeProgress: false, items: [
        {id: 142, title: "Daredevil - Season 1", rel: "2015-04", episodes: 13, r: 700, c: 60}, 
        {id: 473, title: "Jessica Jones - Season 1", rel: "2015-11", episodes: 13, r: 650, c: 61}, 
        {id: 793, title: "Daredevil - Season 2", rel: "2016-03", episodes: 13, r: 700, c: 62}, 
        {id: 401, title: "Luke Cage - Season 1", rel: "2016-09", episodes: 13, r: 650, c: 63}, 
        {id: 927, title: "Iron Fist - Season 1", rel: "2017-03", episodes: 13, r: 650, c: 64}, 
        {id: 874, title: "The Defenders", rel: "2017-08", episodes: 8, r: 400, c: 65}, 
        {id: 162, title: "The Punisher - Season 1", rel: "2017-11", episodes: 13, r: 650, c: 66}, 
        {id: 889, title: "Jessica Jones - Season 2", rel: "2018-03", episodes: 13, r: 650, c: 67}, 
        {id: 542, title: "Luke Cage - Season 2", rel: "2018-06", episodes: 13, r: 650, c: 68}, 
        {id: 165, title: "Iron Fist - Season 2", rel: "2018-09", episodes: 10, r: 500, c: 69}, 
        {id: 266, title: "Daredevil - Season 3", rel: "2018-10", episodes: 13, r: 700, c: 70}, 
        {id: 309, title: "The Punisher - Season 2", rel: "2019-01", episodes: 13, r: 650, c: 71}, 
        {id: 599, title: "Jessica Jones - Season 3", rel: "2019-06", episodes: 13, r: 650, c: 72}
    ] },
    { category: "Fox's X-Men Universe", color: "#d35400", excludeProgress: false, items: [
        {id: 235, title: "X-Men (2000)", rel: "2000-07", r: 104, c: 100, dd: true}, 
        {id: 463, title: "X2: X-Men United (2003)", rel: "2003-05", r: 134, c: 101, dd: true}, 
        {id: 981, title: "X-Men: The Last Stand (2006)", rel: "2006-05", r: 104, c: 102}, 
        {id: 823, title: "X-Men Origins: Wolverine (2009)", rel: "2009-05", r: 107, c: 103}, 
        {id: 922, title: "X-Men: First Class (2011)", rel: "2011-06", r: 132, c: 104}, 
        {id: 959, title: "The Wolverine (2013)", rel: "2013-07", r: 126, c: 105}, 
        {id: 133, title: "X-Men: Days of Future Past (2014)", rel: "2014-05", r: 132, c: 106}, 
        {id: 128, title: "Deadpool (2016)", rel: "2016-02", r: 108, c: 107}, 
        {id: 508, title: "X-Men: Apocalypse (2016)", rel: "2016-05", r: 144, c: 108}, 
        {id: 433, title: "Logan (2017)", rel: "2017-03", r: 137, c: 109}, 
        {id: 854, title: "Legion", rel: "2017-02", episodes: 27, r: 1350, c: 109.1}, 
        {id: 299, title: "The Gifted", rel: "2017-10", episodes: 29, r: 1250, c: 109.2}, 
        {id: 189, title: "Deadpool 2 (2018)", rel: "2018-05", r: 119, c: 110}, 
        {id: 881, title: "X-Men: Dark Phoenix (2019)", rel: "2019-06", r: 114, c: 111}, 
        {id: 157, title: "The New Mutants (2020)", rel: "2020-08", r: 94, c: 112}
    ] },
    { category: "Fox's Fantastic Four", color: "#2980b9", excludeProgress: false, items: [
        {id: 776, title: "Fantastic Four (1994)", rel: "1994-01", r: 90, c: 120}, 
        {id: 483, title: "Fantastic Four (2005)", rel: "2005-07", r: 106, c: 121}, 
        {id: 749, title: "Fantastic Four: Rise of the Silver Surfer (2007)", rel: "2007-06", r: 92, c: 122}, 
        {id: 548, title: "Fantastic Four (2015)", rel: "2015-08", r: 100, c: 123}
    ] },
    { category: "Sony's Spider-Man Legacy", color: "#ff4757", excludeProgress: false, items: [
        {id: 625, title: "Spider-Man (2002)", rel: "2002-05", r: 121, c: 130}, 
        {id: 176, title: "Spider-Man 2 (2004)", rel: "2004-06", r: 127, c: 131}, 
        {id: 256, title: "Spider-Man 3 (2007)", rel: "2007-05", r: 139, c: 132}, 
        {id: 331, title: "The Amazing Spider-Man (2012)", rel: "2012-07", r: 136, c: 133}, 
        {id: 836, title: "The Amazing Spider-Man 2 (2014)", rel: "2014-05", r: 142, c: 134}, 
        {id: 436, title: "Venom (2018)", rel: "2018-10", r: 112, c: 135}, 
        {id: 671, title: "Spider-Man: Into the Spider-Verse (2018)", rel: "2018-12", r: 117, c: 136}, 
        {id: 296, title: "Venom: Let There Be Carnage (2021)", rel: "2021-10", r: 97, c: 137}, 
        {id: 719, title: "Morbius (2022)", rel: "2022-04", r: 104, c: 138}, 
        {id: 120, title: "Spider-Man: Across the Spider-Verse (2023)", rel: "2023-06", r: 140, c: 139}, 
        {id: 677, title: "Madame Web (2024)", rel: "2024-02", r: 116, c: 140}, 
        {id: 185, title: "Kraven the Hunter (2024)", rel: "2024-12", r: 120, c: 141}, 
        {id: 745, title: "Venom: The Last Dance (2024)", rel: "2024-10", r: 120, c: 142}, 
        {id: 365, title: "Spider-Noir", rel: "2026-05", episodes: 8, r: 400, c: 143},
        {id: 111, title: "Spider-Man: Beyond the Spider-Verse (2027)", rel: "2027-06-18", r: 140, c: 144, upcoming: true}
    ] },
    { category: "Legacy Marvel Television", color: "#1abc9c", excludeProgress: false, items: [
        {id: 233, title: "Agents of S.H.I.E.L.D. - Season 1", rel: "2013-09", episodes: 22, r: 950, c: 80}, 
        {id: 151, title: "Agents of S.H.I.E.L.D. - Season 2", rel: "2014-09", episodes: 22, r: 950, c: 81}, 
        {id: 994, title: "Agents of S.H.I.E.L.D. - Season 3", rel: "2015-09", episodes: 22, r: 950, c: 82}, 
        {id: 408, title: "Agents of S.H.I.E.L.D. - Season 4", rel: "2016-09", episodes: 22, r: 950, c: 83}, 
        {id: 661, title: "Agents of S.H.I.E.L.D. - Season 5", rel: "2017-12", episodes: 22, r: 950, c: 84}, 
        {id: 593, title: "Agents of S.H.I.E.L.D. - Season 6", rel: "2019-05", episodes: 13, r: 550, c: 85}, 
        {id: 446, title: "Agents of S.H.I.E.L.D. - Season 7", rel: "2020-05", episodes: 13, r: 550, c: 86}, 
        {id: 611, title: "Agent Carter - Season 1", rel: "2015-01", episodes: 8, r: 350, c: 87}, 
        {id: 512, title: "Agent Carter - Season 2", rel: "2016-01", episodes: 10, r: 420, c: 88}, 
        {id: 676, title: "Inhumans (2017)", rel: "2017-09", episodes: 8, r: 350, c: 89}, 
        {id: 321, title: "Runaways - Season 1", rel: "2017-11", episodes: 10, r: 450, c: 90}, 
        {id: 650, title: "Runaways - Season 2", rel: "2018-12", episodes: 13, r: 600, c: 91}, 
        {id: 933, title: "Runaways - Season 3", rel: "2019-12", episodes: 10, r: 450, c: 92}, 
        {id: 338, title: "Cloak & Dagger - Season 1", rel: "2018-06", episodes: 10, r: 450, c: 93}, 
        {id: 571, title: "Cloak & Dagger - Season 2", rel: "2019-04", episodes: 10, r: 450, c: 94}, 
        {id: 251, title: "Helstrom", rel: "2020-10", episodes: 10, r: 450, c: 95},
        {id: 782, title: "Agents of S.H.I.E.L.D.: Slingshot (2016)", rel: "2016-12", episodes: 6, r: 40, c: 83.5},
        {id: 458, title: "Hit-Monkey - Season 1", rel: "2021-11", episodes: 10, r: 225, c: 96},
        {id: 246, title: "Hit-Monkey - Season 2", rel: "2022-07", episodes: 10, r: 230, c: 96.1},
        {id: 490, title: "M.O.D.O.K. (2021)", rel: "2021-05", episodes: 10, r: 225, c: 97}
    ] },
    { category: "Multiverse Legacy & Standalones", color: "#95a5a6", excludeProgress: true, items: [
        {id: 692, title: "Supaidāman (Japanese Spider-Man)", rel: "1978-05", episodes: 41, r: 1000, c: 147.1}, 
        {id: 169, title: "Howard the Duck (1986)", rel: "1986-08", r: 110, c: 148}, 
        {id: 270, title: "The Punisher (1989)", rel: "1989-10", r: 89, c: 149}, 
        {id: 761, title: "Captain America (1990)", rel: "1990-12", r: 97, c: 149.1}, 
        {id: 637, title: "Blade (1998)", rel: "1998-08", r: 120, c: 150}, 
        {id: 648, title: "Blade II (2002)", rel: "2002-03", r: 117, c: 151}, 
        {id: 894, title: "Daredevil (2003)", rel: "2003-02", r: 103, c: 152}, 
        {id: 334, title: "Hulk (2003)", rel: "2003-06", r: 138, c: 153}, 
        {id: 851, title: "Blade: Trinity (2004)", rel: "2004-12", r: 113, c: 154}, 
        {id: 457, title: "The Punisher (2004)", rel: "2004-04", r: 124, c: 155}, 
        {id: 747, title: "Elektra (2005)", rel: "2005-01", r: 97, c: 156}, 
        {id: 631, title: "Man-Thing (2005)", rel: "2005-04", r: 97, c: 156.1}, 
        {id: 498, title: "Ghost Rider (2007)", rel: "2007-02", r: 114, c: 157}, 
        {id: 285, title: "Punisher: War Zone (2008)", rel: "2008-12", r: 103, c: 158}, 
        {id: 254, title: "Ghost Rider: Spirit of Vengeance (2011)", rel: "2011-12", r: 95, c: 159},
        {id: 594, title: "The Amazing Spider-Man (1977)", rel: "1977-09", episodes: 13, r: 620, c: 146.8},
        {id: 380, title: "The Incredible Hulk (1977)", rel: "1977-11", episodes: 80, r: 3400, c: 146.9},
        {id: 758, title: "Doctor Strange (1978)", rel: "1978-09", r: 94, c: 147.2},
        {id: 929, title: "Captain America (1979)", rel: "1979-01", r: 97, c: 147.3},
        {id: 807, title: "Captain America II: Death Too Soon (1979)", rel: "1979-11", r: 96, c: 147.4},
        {id: 985, title: "The Incredible Hulk Returns (1988)", rel: "1988-05", r: 96, c: 148.5},
        {id: 715, title: "The Trial of the Incredible Hulk (1989)", rel: "1989-05", r: 96, c: 148.6},
        {id: 101, title: "The Death of the Incredible Hulk (1990)", rel: "1990-02", r: 96, c: 149.2},
        {id: 777, title: "Generation X (1996)", rel: "1996-02", r: 90, c: 149.5},
        {id: 739, title: "Nick Fury: Agent of S.H.I.E.L.D. (1998)", rel: "1998-05", r: 90, c: 149.6},
        {id: 248, title: "Blade: The Series", rel: "2006-06", episodes: 12, r: 540, c: 156.5}
    ] },
    { category: "Marvel Animated Legacy", color: "#f39c12", excludeProgress: true, items: [
        {id: 626, title: "X-Men: The Animated Series", rel: "1992-10", episodes: 76, r: 1600, c: 160}, 
        {id: 252, title: "Spider-Man: The Animated Series (1994)", rel: "1994-11", episodes: 65, r: 1350, c: 161}, 
        {id: 977, title: "X-Men: Evolution", rel: "2000-11", episodes: 52, r: 1100, c: 162}, 
        {id: 501, title: "Ultimate Avengers: The Movie (2006)", rel: "2006-02", r: 72, c: 163}, 
        {id: 127, title: "Ultimate Avengers 2 (2006)", rel: "2006-08", r: 73, c: 164}, 
        {id: 277, title: "The Invincible Iron Man (2007)", rel: "2007-01", r: 83, c: 165}, 
        {id: 106, title: "Doctor Strange: The Sorcerer Supreme (2007)", rel: "2007-08", r: 76, c: 166}, 
        {id: 549, title: "The Spectacular Spider-Man", rel: "2008-03", episodes: 26, r: 550, c: 167}, 
        {id: 405, title: "Next Avengers: Heroes of Tomorrow (2008)", rel: "2008-09", r: 78, c: 168}, 
        {id: 751, title: "Wolverine and the X-Men", rel: "2009-01", episodes: 26, r: 550, c: 169}, 
        {id: 342, title: "Hulk Vs. (2009)", rel: "2009-01", r: 82, c: 170}, 
        {id: 822, title: "Planet Hulk (2010)", rel: "2010-02", r: 81, c: 171}, 
        {id: 662, title: "The Avengers: Earth's Mightiest Heroes", rel: "2010-09", episodes: 52, r: 1100, c: 172}, 
        {id: 358, title: "Thor: Tales of Asgard (2011)", rel: "2011-04", r: 77, c: 173}, 
        {id: 901, title: "X-Men '97 - Season 1", rel: "2024-03", episodes: 10, r: 350, c: 174}, 
        {id: 960, title: "X-Men '97 - Season 2", rel: "2026-07", episodes: 9, r: 315, c: 174.1}, 
        {id: 323, title: "Marvel Anime: Iron Man", rel: "2010-10", episodes: 12, r: 280, c: 175}, 
        {id: 282, title: "Marvel Anime: Wolverine", rel: "2011-04", episodes: 12, r: 280, c: 176}, 
        {id: 221, title: "Marvel Anime: X-Men", rel: "2011-10", episodes: 12, r: 280, c: 177}, 
        {id: 861, title: "Marvel Anime: Blade", rel: "2011-07", episodes: 12, r: 280, c: 178}, 
        {id: 465, title: "Marvel Disk Wars: The Avengers", rel: "2014-04", episodes: 51, r: 1120, c: 179}, 
        {id: 121, title: "Marvel Future Avengers", rel: "2017-10", episodes: 39, r: 850, c: 180}, 
        {id: 995, title: "Phineas and Ferb: Mission Marvel (2013)", rel: "2013-08", r: 44, c: 181}, 
        {id: 455, title: "LEGO Marvel Super Heroes: Maximum Overload (2013)", rel: "2013-11", r: 22, c: 182}, 
        {id: 602, title: "LEGO Marvel Super Heroes: Avengers Reassembled! (2015)", rel: "2015-10", r: 22, c: 183}, 
        {id: 236, title: "LEGO Marvel Spider-Man: Vexed by Venom (2019)", rel: "2019-10", r: 22, c: 184}, 
        {id: 740, title: "The Good, the Bart, and the Loki (2021)", rel: "2021-12", r: 6, c: 184.1}, 
        {id: 204, title: "LEGO Marvel Avengers: Code Red (2023)", rel: "2023-11", r: 44, c: 185},
        {id: 550, title: "Spider-Man and His Amazing Friends (1981)", rel: "1981-09", episodes: 24, r: 530, c: 159.5},
        {id: 476, title: "Iron Man (1994)", rel: "1994-09", episodes: 26, r: 570, c: 160.5},
        {id: 315, title: "Fantastic Four: The Animated Series (1994)", rel: "1994-09", episodes: 26, r: 570, c: 160.6},
        {id: 160, title: "The Incredible Hulk (1996)", rel: "1996-09", episodes: 21, r: 460, c: 161.1},
        {id: 690, title: "Silver Surfer (1998)", rel: "1998-02", episodes: 13, r: 285, c: 161.2},
        {id: 938, title: "Spider-Man Unlimited (1999)", rel: "1999-10", episodes: 13, r: 285, c: 161.3},
        {id: 304, title: "Avengers: United They Stand (1999)", rel: "1999-09", episodes: 13, r: 285, c: 161.4},
        {id: 445, title: "Spider-Man: The New Animated Series (2003)", rel: "2003-07", episodes: 13, r: 285, c: 162.1},
        {id: 797, title: "Fantastic Four: World's Greatest Heroes (2006)", rel: "2006-09", episodes: 26, r: 570, c: 164.1},
        {id: 917, title: "Iron Man: Armored Adventures (2008)", rel: "2008-09", episodes: 52, r: 1140, c: 166.1},
        {id: 962, title: "The Super Hero Squad Show (2009)", rel: "2009-09", episodes: 52, r: 1140, c: 169.1},
        {id: 119, title: "Ultimate Spider-Man (2012)", rel: "2012-04", episodes: 104, r: 2290, c: 173.1},
        {id: 939, title: "Avengers Assemble (2013)", rel: "2013-05", episodes: 127, r: 2800, c: 173.2},
        {id: 621, title: "Hulk and the Agents of S.M.A.S.H. (2013)", rel: "2013-08", episodes: 52, r: 1140, c: 173.3},
        {id: 328, title: "Guardians of the Galaxy (2015)", rel: "2015-09", episodes: 79, r: 1650, c: 173.4},
        {id: 193, title: "Marvel's Spider-Man (2017)", rel: "2017-08", episodes: 58, r: 1300, c: 173.5},
        {id: 533, title: "Iron Man: Rise of Technovore (2013)", rel: "2013-04", r: 80, c: 178.1},
        {id: 554, title: "Avengers Confidential: Black Widow & Punisher (2014)", rel: "2014-03", r: 76, c: 178.2},
        {id: 215, title: "Big Hero 6 (2014)", rel: "2014-11", r: 102, c: 181.1},
        {id: 652, title: "Moon Girl and Devil Dinosaur", rel: "2023-02", episodes: 30, r: 660, c: 185.1}
    ] }
];

/* A title is "upcoming" until its release date arrives (rel is "YYYY-MM-DD", or "YYYY-MM" when only the month is known).
   This replaces hand-set upcoming flags, so titles unlock on their own. Titles with no date keep their flag. */
function relDate(rel) { if (!rel) return null; const [y, m, d] = rel.split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); }

function relExact(rel) { return !!rel && rel.length === 10; }

db.forEach(sec => sec.items.forEach(i => { const d = relDate(i.rel); if (d) i.upcoming = d > new Date(); }));

const allDbItems = db.flatMap(s => s.items.map(i => ({...i, sectionColor: s.color, excludeProgress: s.excludeProgress, category: s.category})));

const CATEGORY_RENAMES = { "Fox's Fantastic Four (Legacy)": "Fox's Fantastic Four" };

/* Categories hidden while "Non-Canon & Animation" is OFF (same ones render() skips) */
const NON_CANON_CATEGORIES = ["Multiverse Legacy & Standalones", "Marvel Animated Legacy"];

const _itemIndex = new Map(allDbItems.map(i => [String(i.id), i])), _titleIndex = new Map(allDbItems.map(i => [i.title, i]));

function itemById(id) { return _itemIndex.get(String(id)) || null; }

function itemByTitle(t) { return _titleIndex.get(t) || null; }

/* "Loki - Season 1" -> next is "Loki - Season 2", wherever that season lives (it can be in another phase) */
let _seasonIdx = null;

function seasonParts(item) {
    const m = item.title.replace(/\s\(\d{4}\)/, '').match(/^(.*?)\s*-\s*Season\s+(\d+)\b/i);
    return m ? { base: m[1].trim().toLowerCase(), n: +m[2] } : null;
}

function nextSeasonOf(item) {
    if (!_seasonIdx) {
        _seasonIdx = {};
        allDbItems.forEach(i => { const p = seasonParts(i); if (p) (_seasonIdx[p.base] = _seasonIdx[p.base] || {})[p.n] = i; });
    }
    const p = seasonParts(item);
    return (p && _seasonIdx[p.base] && _seasonIdx[p.base][p.n + 1]) || null;
}

function showNameOf(item) { return item.title.replace(/\s\(\d{4}\)/, '').replace(/\s*-\s*Season\s+\d+\b.*$/i, '').trim(); }

function seasonList(item) {
    if (!seasonParts(item)) return [];
    nextSeasonOf(item);                                   // makes sure the season index is built
    const m = _seasonIdx[seasonParts(item).base] || {};
    return Object.keys(m).map(Number).sort((a, b) => a - b).map(n => m[n]);
}

function escHtml(str) { return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

function fmtDur(m) { m = Math.round(m); const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mm = m % 60; return d ? `${d}d ${h}h` : (h ? `${h}h ${mm}m` : `${mm}m`); }

const isCanonItem = it => !NON_CANON_CATEGORIES.includes(it.category);
