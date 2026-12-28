// Ornaments for the finished book: between scenes, and under chapter titles. A few come with Skaldry as outlines, and
// authors can add pictures of their own, which are kept in the project's assets folder as black on a clear background.
// The export options hold the choice for each place: `sceneBreak` ('' is the text in `sep`, 'blank' an empty line) and
// `titleOrnament`, with a size for each, and `ornaments`, the list of pictures the author added.
'use strict';

// Sizes are in hundredths of the type size.
const ORNAMENTS = {
  stars: {
    name: 'Three stars',
    w: 210,
    h: 44,
    path: 'M22 22C24.1 13.6 29.1 7.3 22 1C14.9 7.3 19.9 13.6 22 22ZM22 22C30.3 19.6 38.3 20.8 40.2 11.5C31.2 8.5 28.2 16 22 22ZM22 22C28.2 28 31.2 35.5 40.2 32.5C38.3 23.2 30.3 24.4 22 22ZM22 22C19.9 30.4 14.9 36.7 22 43C29.1 36.7 24.1 30.4 22 22ZM22 22C13.7 24.4 5.7 23.2 3.8 32.5C12.8 35.5 15.8 28 22 22ZM22 22C15.8 16 12.8 8.5 3.8 11.5C5.7 20.8 13.7 19.6 22 22ZM105 22C107.1 13.6 112.1 7.3 105 1C97.9 7.3 102.9 13.6 105 22ZM105 22C113.3 19.6 121.3 20.8 123.2 11.5C114.2 8.5 111.2 16 105 22ZM105 22C111.2 28 114.2 35.5 123.2 32.5C121.3 23.2 113.3 24.4 105 22ZM105 22C102.9 30.4 97.9 36.7 105 43C112.1 36.7 107.1 30.4 105 22ZM105 22C96.7 24.4 88.7 23.2 86.8 32.5C95.8 35.5 98.8 28 105 22ZM105 22C98.8 16 95.8 8.5 86.8 11.5C88.7 20.8 96.7 19.6 105 22ZM188 22C190.1 13.6 195.1 7.3 188 1C180.9 7.3 185.9 13.6 188 22ZM188 22C196.3 19.6 204.3 20.8 206.2 11.5C197.2 8.5 194.2 16 188 22ZM188 22C194.2 28 197.2 35.5 206.2 32.5C204.3 23.2 196.3 24.4 188 22ZM188 22C185.9 30.4 180.9 36.7 188 43C195.1 36.7 190.1 30.4 188 22ZM188 22C179.7 24.4 171.7 23.2 169.8 32.5C178.8 35.5 181.8 28 188 22ZM188 22C181.8 16 178.8 8.5 169.8 11.5C171.7 20.8 179.7 19.6 188 22Z'
  },
  diamond: {
    name: 'Diamond',
    w: 40,
    h: 40,
    path: 'M5 20L20 0L35 20L20 40Z'
  },
  diamonds: {
    name: 'Three diamonds',
    w: 150,
    h: 40,
    path: 'M11 20L20 8L29 20L20 32ZM60 20L75 0L90 20L75 40ZM121 20L130 8L139 20L130 32Z'
  },
  dots: {
    name: 'Three dots',
    w: 150,
    h: 20,
    path: 'M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM68 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM133 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z'
  },
  line: {
    name: 'Line',
    w: 400,
    h: 12,
    path: 'M0 6L200 3.2L400 6L200 8.8Z'
  },
  'line-diamond': {
    name: 'Line and diamond',
    w: 480,
    h: 36,
    path: 'M0 18L195 16L195 20ZM480 18L285 16L285 20ZM226.5 18L240 0L253.5 18L240 36ZM207 18L212 11.5L217 18L212 24.5ZM263 18L268 11.5L273 18L268 24.5Z'
  },
  wave: {
    name: 'Wave',
    w: 330,
    h: 60,
    path: 'M8.1 30.5C11.4 29.8 21.2 27.3 27.8 25.7C34.3 24 40.9 22.1 47.5 20.6C54 19.1 60.6 17.6 67.1 16.7C73.7 15.8 80.2 15.1 86.7 15.2C93.1 15.2 99.5 15.8 105.7 16.9C112 18 118.2 19.7 124.4 21.7C130.7 23.6 136.8 26.1 143.1 28.6C149.5 31.1 155.9 34 162.4 36.5C168.9 39 175.6 41.7 182.4 43.8C189.2 45.9 196.1 47.8 202.9 49C209.8 50.2 216.7 50.9 223.5 51.1C230.3 51.2 237 50.7 243.7 49.9C250.3 49.1 256.9 47.7 263.4 46.2C269.9 44.7 276.4 42.8 283 41C289.5 39.2 296 37.2 302.5 35.4C309 33.7 318.9 31.5 322.1 30.5C325.3 29.5 325.2 28.9 321.9 29.5C318.6 30.2 308.8 32.7 302.2 34.3C295.7 36 289.1 37.9 282.5 39.4C276 40.9 269.4 42.4 262.9 43.3C256.3 44.2 249.8 44.9 243.3 44.8C236.9 44.8 230.5 44.2 224.3 43.1C218 42 211.8 40.3 205.6 38.3C199.3 36.4 193.2 33.9 186.9 31.4C180.5 28.9 174.1 26 167.6 23.5C161.1 21 154.4 18.3 147.6 16.2C140.8 14.1 133.9 12.2 127.1 11C120.2 9.8 113.3 9.1 106.5 8.9C99.7 8.8 93 9.3 86.3 10.1C79.7 10.9 73.1 12.3 66.6 13.8C60.1 15.3 53.6 17.2 47 19C40.5 20.8 34 22.8 27.5 24.6C21 26.3 11.1 28.5 7.9 29.5C4.7 30.5 4.8 31.1 8.1 30.5Z'
  },
  leaves: {
    name: 'Leaves',
    w: 440,
    h: 90,
    path: 'M212 45a8 8 0 1 0 16 0a8 8 0 1 0 -16 0ZM237.6 46.8C240.1 47.8 248 48.7 253.1 49.3C258.2 49.9 263.2 50.2 268.1 50.3C273.1 50.5 278 50.3 282.9 50.1C287.9 49.9 292.7 49.4 297.6 49C302.5 48.5 307.4 47.8 312.3 47.2C317.2 46.6 322.1 45.8 327.2 45.1C332.2 44.5 337.2 43.7 342.3 43.1C347.4 42.5 352.6 41.8 357.9 41.3C363.2 40.9 368.6 40.4 374.2 40.2C379.7 40 385.3 39.8 391.1 40C396.9 40.1 402.9 40.4 409 41C415.1 41.6 424.7 43.2 427.9 43.5C431.1 43.7 431.2 43.1 428.1 42.5C425 41.9 415.3 40.4 409.1 39.8C403 39.1 397 38.7 391.2 38.5C385.3 38.3 379.7 38.4 374.1 38.6C368.5 38.7 363.1 39.1 357.8 39.5C352.4 39.9 347.2 40.5 342.1 41C336.9 41.6 331.9 42.2 326.8 42.9C321.8 43.5 316.9 44.1 312 44.7C307.1 45.3 302.2 45.8 297.4 46.2C292.5 46.6 287.7 47 282.8 47.2C278 47.3 273.1 47.4 268.2 47.2C263.3 47 258.4 46.6 253.5 46C248.5 45.3 241 43.1 238.4 43.2C235.8 43.4 235.2 45.7 237.6 46.8ZM262 49.5C277.5 51.5 289.2 40.6 291.3 22.2C273.8 27 264.4 37.4 262 49.5ZM280 50C295.1 47.7 306.3 58.1 307.8 75.9C291 71.7 282 61.7 280 50ZM308 47.5C323.4 50.2 335.6 39.9 338.6 21.7C320.9 25.6 311 35.6 308 47.5ZM328 45C343 41.9 354.6 51.7 357.1 69.5C340 66.1 330.6 56.6 328 45ZM356 41C368.7 44.5 379.9 36.8 384.1 21.8C368.9 23.7 359.6 31.2 356 41ZM374 40C386.3 36.5 396.7 43.9 400 58.6C385.6 56.9 377 49.5 374 40ZM201.6 43.2C199 43.1 191.5 45.3 186.5 46C181.6 46.6 176.7 47 171.8 47.2C166.9 47.4 162 47.3 157.2 47.2C152.3 47 147.5 46.6 142.6 46.2C137.8 45.8 132.9 45.3 128 44.7C123.1 44.1 118.2 43.5 113.2 42.9C108.1 42.2 103.1 41.6 97.9 41C92.8 40.5 87.6 39.9 82.2 39.5C76.9 39.1 71.5 38.7 65.9 38.6C60.3 38.4 54.7 38.3 48.8 38.5C43 38.7 37 39.1 30.9 39.8C24.7 40.4 15 41.9 11.9 42.5C8.8 43.1 8.9 43.7 12.1 43.5C15.3 43.2 24.9 41.6 31 41C37.1 40.4 43.1 40.1 48.9 40C54.7 39.8 60.3 40 65.8 40.2C71.4 40.4 76.8 40.9 82.1 41.3C87.4 41.8 92.6 42.5 97.7 43.1C102.8 43.7 107.8 44.5 112.8 45.1C117.9 45.8 122.8 46.6 127.7 47.2C132.6 47.8 137.5 48.5 142.4 49C147.3 49.4 152.1 49.9 157.1 50.1C162 50.3 166.9 50.5 171.9 50.3C176.8 50.2 181.8 49.9 186.9 49.3C192 48.7 199.9 47.8 202.4 46.8C204.8 45.7 204.2 43.4 201.6 43.2ZM178 49.5C162.5 51.5 150.8 40.6 148.7 22.2C166.2 27 175.6 37.4 178 49.5ZM160 50C144.9 47.7 133.7 58.1 132.2 75.9C149 71.7 158 61.7 160 50ZM132 47.5C116.6 50.2 104.4 39.9 101.4 21.7C119.1 25.6 129 35.6 132 47.5ZM112 45C97 41.9 85.4 51.7 82.9 69.5C100 66.1 109.4 56.6 112 45ZM84 41C71.3 44.5 60.1 36.8 55.9 21.8C71.1 23.7 80.4 31.2 84 41ZM66 40C53.7 36.5 43.3 43.9 40 58.6C54.4 56.9 63 49.5 66 40Z'
  },
  scroll: {
    name: 'Scrolls',
    w: 520,
    h: 110,
    path: 'M248 58L260 41L272 58L260 75ZM283.5 58.5C285.4 60.1 291.5 64.7 295.4 66.8C299.3 68.9 303.2 70.4 307 71.3C310.9 72.2 314.7 72.5 318.6 72.4C322.5 72.3 326.3 71.7 330.2 70.7C334.1 69.8 337.9 68.3 341.9 66.7C345.8 65.1 349.7 63.1 353.7 61C357.6 58.9 361.6 56.5 365.7 54.1C369.8 51.7 373.9 49.1 378.1 46.6C382.2 44.1 386.5 41.5 390.8 39.1C395.2 36.7 399.6 34.3 404.1 32.2C408.6 30 413.2 28 418 26.2C422.7 24.5 427.5 23 432.5 21.9C437.5 20.7 442.4 19.3 447.9 19.5C453.5 19.6 460.4 19.8 465.8 22.7C471.2 25.5 477.5 31.2 480.4 36.6C483.4 41.9 484.4 49.2 483.7 54.8C482.9 60.3 479.6 66.3 476 70C472.4 73.7 466.6 76.3 461.9 77C457.1 77.7 451.4 76.4 447.5 74.3C443.6 72.2 440 68.1 438.3 64.3C436.6 60.5 436.3 55.5 437.1 51.7C438 48 440.6 44.1 443.3 41.8C446 39.5 450.2 38.1 453.5 37.9C456.8 37.8 460.6 39.1 463.1 40.8C465.5 42.6 467.6 45.7 468.4 48.3C469.2 51 468.9 54.3 468 56.7C467.1 59 465 61.2 463.1 62.3C461.2 63.5 458.5 63.8 456.5 63.5C454.6 63.2 452.7 61.8 451.6 60.6C450.5 59.4 450.5 56.9 450 56.2C449.5 55.4 448.6 55.3 448.6 56.2C448.7 57 449.3 60 450.5 61.5C451.8 63 454 64.5 456.2 65C458.5 65.4 461.6 65.3 464 64.1C466.3 62.9 469.1 60.5 470.4 57.7C471.6 55 472.4 50.9 471.6 47.5C470.9 44.2 468.7 40 465.7 37.5C462.7 35.1 457.9 32.9 453.5 32.8C449.2 32.7 443.5 34.1 439.7 37C435.8 39.8 431.9 44.8 430.4 49.9C429 54.9 429 61.9 431.1 67.2C433.2 72.5 437.8 78.6 443.1 81.7C448.4 84.9 456.3 87 463 86.2C469.6 85.4 477.7 82 482.8 77C487.9 72.1 492.5 63.9 493.7 56.4C494.8 48.8 493.5 38.9 489.6 31.7C485.7 24.6 477.5 17.1 470.4 13.3C463.3 9.6 453.8 9.4 447.1 9.2C440.4 9.1 435.6 10.8 430.2 12.2C424.7 13.5 419.5 15.4 414.5 17.4C409.5 19.4 404.7 21.8 400.1 24.3C395.4 26.7 391 29.4 386.7 32.1C382.3 34.8 378.2 37.7 374.1 40.5C370 43.2 366.1 46 362.2 48.7C358.4 51.3 354.6 53.9 350.9 56.2C347.2 58.5 343.5 60.7 339.9 62.5C336.3 64.4 332.7 66 329.1 67.2C325.6 68.3 322 69.2 318.4 69.6C314.8 69.9 311.2 69.9 307.5 69.2C303.8 68.5 300 67.3 296.2 65.3C292.3 63.4 286.6 58.6 284.5 57.5C282.3 56.3 281.7 57 283.5 58.5ZM449 54a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM342.8 64.7C344.9 65.1 351.4 65.3 355.2 64.3C359 63.3 362.8 61.2 365.6 58.8C368.3 56.3 370.6 52.8 371.8 49.5C373 46.2 373.2 42.2 372.7 38.9C372.2 35.7 370.6 32.3 368.7 29.8C366.8 27.3 363.9 25.3 361.2 24.1C358.5 22.9 355.2 22.6 352.4 22.9C349.7 23.2 346.8 24.4 344.8 25.9C342.7 27.4 341 29.7 340 31.8C339 34 338.7 36.6 338.9 38.7C339.1 40.8 340 43 341.2 44.6C342.3 46.2 344 47.4 345.6 48.1C347.1 48.8 349 48.9 350.5 48.8C352 48.6 353.4 47.8 354.4 47C355.4 46.2 356 45 356.3 44C356.7 43 356.5 41.6 356.3 41.2C356.1 40.7 355.6 41 355.3 41.3C355 41.7 355 42.7 354.6 43.3C354.2 43.9 353.6 44.5 352.8 44.8C352.1 45.1 351.2 45.4 350.2 45.3C349.3 45.2 348.3 44.9 347.4 44.4C346.6 43.8 345.7 42.9 345.1 41.9C344.6 40.9 344.2 39.6 344.2 38.3C344.2 37 344.4 35.5 345.1 34.2C345.8 33 346.9 31.6 348.2 30.7C349.6 29.8 351.4 29 353.1 28.8C354.9 28.7 357.1 28.8 358.9 29.6C360.8 30.4 362.8 31.7 364.2 33.4C365.7 35.1 366.9 37.5 367.4 39.9C367.9 42.4 367.9 45.3 367.1 48C366.3 50.6 364.8 53.5 362.6 55.6C360.4 57.8 357.5 59.8 354.2 60.8C350.9 61.9 344.6 61.2 342.8 61.8C340.9 62.5 340.8 64.3 342.8 64.7ZM347.4 40a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0ZM235.5 57.5C233.4 58.6 227.7 63.4 223.8 65.3C220 67.3 216.2 68.5 212.5 69.2C208.8 69.9 205.2 69.9 201.6 69.6C198 69.2 194.4 68.3 190.9 67.2C187.3 66 183.7 64.4 180.1 62.5C176.5 60.7 172.8 58.5 169.1 56.2C165.4 53.9 161.6 51.3 157.8 48.7C153.9 46 150 43.2 145.9 40.5C141.8 37.7 137.7 34.8 133.3 32.1C129 29.4 124.6 26.7 119.9 24.3C115.3 21.8 110.5 19.4 105.5 17.4C100.5 15.4 95.3 13.5 89.8 12.2C84.4 10.8 79.6 9.1 72.9 9.2C66.2 9.4 56.7 9.6 49.6 13.3C42.5 17.1 34.3 24.6 30.4 31.7C26.5 38.9 25.2 48.8 26.3 56.4C27.5 63.9 32.1 72.1 37.2 77C42.3 82 50.4 85.4 57 86.2C63.7 87 71.6 84.9 76.9 81.7C82.2 78.6 86.8 72.5 88.9 67.2C91 61.9 91 54.9 89.6 49.9C88.1 44.8 84.2 39.8 80.3 37C76.5 34.1 70.8 32.7 66.5 32.8C62.1 32.9 57.3 35.1 54.3 37.5C51.3 40 49.1 44.2 48.4 47.5C47.6 50.9 48.4 55 49.6 57.7C50.9 60.5 53.7 62.9 56 64.1C58.4 65.3 61.5 65.4 63.8 65C66 64.5 68.2 63 69.5 61.5C70.7 60 71.3 57 71.4 56.2C71.4 55.3 70.5 55.4 70 56.2C69.5 56.9 69.5 59.4 68.4 60.6C67.3 61.8 65.4 63.2 63.5 63.5C61.5 63.8 58.8 63.5 56.9 62.3C55 61.2 52.9 59 52 56.7C51.1 54.3 50.8 51 51.6 48.3C52.4 45.7 54.5 42.6 56.9 40.8C59.4 39.1 63.2 37.8 66.5 37.9C69.8 38.1 74 39.5 76.7 41.8C79.4 44.1 82 48 82.9 51.7C83.7 55.5 83.4 60.5 81.7 64.3C80 68.1 76.4 72.2 72.5 74.3C68.6 76.4 62.9 77.7 58.1 77C53.4 76.3 47.6 73.7 44 70C40.4 66.3 37.1 60.3 36.3 54.8C35.6 49.2 36.6 41.9 39.6 36.6C42.5 31.2 48.8 25.5 54.2 22.7C59.6 19.8 66.5 19.6 72.1 19.5C77.6 19.3 82.5 20.7 87.5 21.9C92.5 23 97.3 24.5 102 26.2C106.8 28 111.4 30 115.9 32.2C120.4 34.3 124.8 36.7 129.2 39.1C133.5 41.5 137.8 44.1 141.9 46.6C146.1 49.1 150.2 51.7 154.3 54.1C158.4 56.5 162.4 58.9 166.3 61C170.3 63.1 174.2 65.1 178.1 66.7C182.1 68.3 185.9 69.8 189.8 70.7C193.7 71.7 197.5 72.3 201.4 72.4C205.3 72.5 209.1 72.2 213 71.3C216.8 70.4 220.7 68.9 224.6 66.8C228.5 64.7 234.6 60.1 236.5 58.5C238.3 57 237.7 56.3 235.5 57.5ZM57 54a7 7 0 1 0 14 0a7 7 0 1 0 -14 0ZM177.2 61.8C175.4 61.2 169.1 61.9 165.8 60.8C162.5 59.8 159.6 57.8 157.4 55.6C155.2 53.5 153.7 50.6 152.9 48C152.1 45.3 152.1 42.4 152.6 39.9C153.1 37.5 154.3 35.1 155.8 33.4C157.2 31.7 159.2 30.4 161.1 29.6C162.9 28.8 165.1 28.7 166.9 28.8C168.6 29 170.4 29.8 171.8 30.7C173.1 31.6 174.2 33 174.9 34.2C175.6 35.5 175.8 37 175.8 38.3C175.8 39.6 175.4 40.9 174.9 41.9C174.3 42.9 173.4 43.8 172.6 44.4C171.7 44.9 170.7 45.2 169.8 45.3C168.8 45.4 167.9 45.1 167.2 44.8C166.4 44.5 165.8 43.9 165.4 43.3C165 42.7 165 41.7 164.7 41.3C164.4 41 163.9 40.7 163.7 41.2C163.5 41.6 163.3 43 163.7 44C164 45 164.6 46.2 165.6 47C166.6 47.8 168 48.6 169.5 48.8C171 48.9 172.9 48.8 174.4 48.1C176 47.4 177.7 46.2 178.8 44.6C180 43 180.9 40.8 181.1 38.7C181.3 36.6 181 34 180 31.8C179 29.7 177.3 27.4 175.2 25.9C173.2 24.4 170.3 23.2 167.6 22.9C164.8 22.6 161.5 22.9 158.8 24.1C156.1 25.3 153.2 27.3 151.3 29.8C149.4 32.3 147.8 35.7 147.3 38.9C146.8 42.2 147 46.2 148.2 49.5C149.4 52.8 151.7 56.3 154.4 58.8C157.2 61.2 161 63.3 164.8 64.3C168.6 65.3 175.1 65.1 177.2 64.7C179.2 64.3 179.1 62.5 177.2 61.8ZM163.4 40a4.6 4.6 0 1 0 9.2 0a4.6 4.6 0 1 0 -9.2 0Z'
  }
};
const ORNAMENT_SIZES = [
  ['small', 'Small', 1],
  ['', 'Medium', 1.5],
  ['large', 'Large', 2.2],
  ['larger', 'Extra large', 3.2]
];
// The room an added picture gets at the small size: as high as a short ornament, or as wide as a long one.
const OWN_ORNAMENT = { w: 700, h: 160 };
const OWN = 'own:';
const ownOrnaments = () => exportOptions().ornaments || [];

// The ornament a choice stands for, or null for text, an empty line, and a picture whose file is gone.
function ornamentShape(choice) {
  if (Object.hasOwn(ORNAMENTS, choice || '')) return { ...ORNAMENTS[choice], id: choice };
  const own = String(choice || '').startsWith(OWN) && ownOrnaments().find(x => OWN + x.asset === choice);
  if (!own || !assetUrl(own.asset)) return null;
  const fit = Math.min(OWN_ORNAMENT.w / own.w, OWN_ORNAMENT.h / own.h);
  return { id: choice, name: own.name, w: own.w * fit, h: own.h * fit, asset: own.asset, pixels: own.w };
}
// The same, at its size on the page: `wide` and `high` are in ems. It never runs past the text.
function ornamentFor(place) {
  const o = exportOptions(),
    shape = ornamentShape(place === 'title' ? o.titleOrnament : o.sceneBreak);
  if (!shape) return null;
  const size = (place === 'title' ? o.titleOrnamentSize : o.sceneBreakSize) || '',
    scale = ORNAMENT_SIZES.find(([k]) => k === size)[2] / 100,
    most = bookTextSize().w / 20 / (o.bookSize || 11.5),
    wide = Math.min(most, shape.w * scale);
  return { ...shape, wide, high: (wide * shape.h) / shape.w };
}
const inEms = n => Math.round(n * 1000) / 1000 + 'em';
// An ornament drawn on screen, in the color of the text around it. An added picture is always black.
function ornamentHtml(shape, wide = shape.wide, high = shape.high) {
  const size = 'style="width:' + inEms(wide) + ';height:' + inEms(high) + '"';
  return shape.asset
    ? '<img class="ornament" ' + size + ' src="' + escapeHtml(assetUrl(shape.asset)) + '" alt="" draggable="false">'
    : '<svg class="ornament" ' + size + ' viewBox="0 0 ' + shape.w + ' ' + shape.h + '" aria-hidden="true"><path d="' + shape.path + '"/></svg>';
}

// --- pictures for Word and EPUB ---
const loadPicture = src =>
  new Promise((done, failed) => {
    const img = new Image();
    img.onload = () => done(img);
    img.onerror = () => failed(new Error('That picture could not be read'));
    img.src = src;
  });
const asDataUrl = blob =>
  new Promise((done, failed) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.onerror = () => failed(new Error('That picture could not be read'));
    reader.readAsDataURL(blob);
  });
// A PNG as base64, `across` pixels wide.
async function ornamentPng(shape, across, color) {
  const canvas = document.createElement('canvas'),
    scale = across / shape.w;
  canvas.width = Math.round(across);
  canvas.height = Math.max(1, Math.round(shape.h * scale));
  const pen = canvas.getContext('2d');
  if (shape.asset) {
    const bytes = await store.readAsset(shape.asset);
    pen.drawImage(await loadPicture(await asDataUrl(new Blob([bytes], { type: 'image/png' }))), 0, 0, canvas.width, canvas.height);
    pen.globalCompositeOperation = 'source-in';
    pen.fillStyle = color;
    pen.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    pen.fillStyle = color;
    pen.scale(scale, scale);
    pen.fill(new Path2D(shape.path));
  }
  return canvas.toDataURL('image/png').split(',')[1];
}
// The ornaments an export needs, by place: { wide, high, png }. Print gets 1,200 dots to the inch, or all that an added
// picture has. An ebook's are gray enough to be seen on a white page and on a black one.
async function exportOrnaments(format) {
  const out = {},
    points = exportOptions().bookSize || 11.5;
  for (const place of ['scene', 'title']) {
    const shape = ornamentFor(place);
    if (!shape) continue;
    const across = format === 'print' ? Math.max(200, (shape.wide * points * 1200) / 72) : 1000;
    try {
      out[place] = { ...shape, png: await ornamentPng(shape, Math.min(across, shape.pixels || 4000), format === 'print' ? '#000' : '#6b6b6b') };
    } catch (e) {
      toast('The ornament \u201c' + shape.name + '\u201d could not be read, so it was left out.');
    }
  }
  return out;
}

// --- adding a picture ---
// An SVG can come without a size, or a very small one, so it is given one that prints well.
function sizedSvg(text) {
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml'),
    svg = doc.documentElement;
  if (!svg || svg.nodeName.toLowerCase() !== 'svg') throw new Error('That picture could not be read');
  const box = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number),
    w = box.length === 4 ? box[2] : parseFloat(svg.getAttribute('width')),
    h = box.length === 4 ? box[3] : parseFloat(svg.getAttribute('height'));
  if (!(w > 0 && h > 0)) throw new Error('That SVG doesn\u2019t say how large it is');
  if (box.length !== 4) svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
  const scale = ORNAMENT_PIXELS / Math.max(w, h);
  svg.setAttribute('width', w * scale);
  svg.setAttribute('height', h * scale);
  return new XMLSerializer().serializeToString(doc);
}
const ORNAMENT_PIXELS = 2400;
// Turns pixels black on a clear background: the darker a dot was, the more of it shows. The lightest art comes out as
// black as the darkest, and white art on a clear background is taken as it is. Returns the box that holds it all.
function inkOnly({ data, width, height }) {
  const ink = new Float32Array(width * height);
  let darkest = 0,
    fullest = 0;
  for (let i = 0; i < ink.length; i++) {
    const [r, g, b, a] = data.subarray(i * 4, i * 4 + 4);
    ink[i] = (a / 255) * (1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255);
    if (ink[i] > darkest) darkest = ink[i];
    if (a > fullest) fullest = a;
  }
  const white = darkest < 0.04;
  let left = width,
    top = height,
    right = -1,
    bottom = -1,
    clear = false;
  for (let i = 0; i < ink.length; i++) {
    const alpha = data[i * 4 + 3];
    if (alpha < 128) clear = true;
    const dark = white ? alpha / (fullest || 1) : ink[i] / darkest,
      seen = dark < 0.05 ? 0 : dark;
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 0;
    data[i * 4 + 3] = Math.round(seen * 255);
    if (!seen) continue;
    const x = i % width,
      y = (i - x) / width;
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return right < 0 || (white && !clear) ? null : { left, top, w: right - left + 1, h: bottom - top + 1 };
}
async function addOrnament(file) {
  if (!store.canAssets) throw new Error('Open a project to add an ornament');
  const svg = /svg/.test(file.type) || /\.svg$/i.test(file.name),
    from = svg ? new Blob([sizedSvg(await file.text())], { type: 'image/svg+xml' }) : file,
    img = await loadPicture(await asDataUrl(from)),
    scale = Math.min(1, ORNAMENT_PIXELS / Math.max(img.naturalWidth, img.naturalHeight)),
    canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  pen.drawImage(img, 0, 0, canvas.width, canvas.height);
  const dots = pen.getImageData(0, 0, canvas.width, canvas.height),
    box = inkOnly(dots);
  if (!box) throw new Error('That picture is blank');
  // The empty edges are cut off, so that it is centered and sized by what can be seen.
  canvas.width = box.w;
  canvas.height = box.h;
  pen.putImageData(dots, -box.left, -box.top);
  const png = await new Promise(done => canvas.toBlob(done, 'image/png')),
    { id } = await store.putAsset(png),
    own = { asset: id, name: file.name.replace(/\.[^.]+$/, '') || 'Ornament', w: box.w, h: box.h };
  setExportOption('ornaments', [...ownOrnaments(), own]);
  return OWN + id;
}
// Takes a picture off the list. Its file stays in the assets folder, so Undo brings it back.
function removeOrnament(choice, done) {
  const before = exportOptions(),
    keys = ['ornaments', 'sceneBreak', 'titleOrnament'],
    was = keys.map(k => [k, before[k]]);
  setExportOption(
    'ornaments',
    ownOrnaments().filter(x => OWN + x.asset !== choice)
  );
  for (const k of keys.slice(1)) if (before[k] === choice) setExportOption(k, '');
  done();
  toast('Ornament removed', 'Undo', () => {
    was.forEach(([k, v]) => setExportOption(k, v));
    done();
  });
}

// --- choosing one ---
// A button that shows what is chosen, and opens all of them to pick from. `none` holds the choices without a picture.
function ornamentField(label, key, none, changed) {
  const choice = exportOptions()[key] || '',
    shape = ornamentShape(choice),
    plain = none.find(([k]) => k === choice) || none[0];
  return h(
    'div',
    { className: 'ornament-field' },
    h('span', {}, label),
    h('button', { className: 'ornament-pick', 'aria-label': label + ': ' + (shape ? shape.name : plain[1]) + '. Change', onclick: () => chooseOrnament(label, key, none, changed) }, ornamentFace(shape, plain[1]))
  );
}
// Drawn to fit a tile of the same size, whatever its shape.
function ornamentFace(shape, name) {
  const face = h('span', { className: 'ornament-face' });
  if (!shape) face.textContent = name;
  else {
    const fit = Math.min(6.5 / shape.w, 1.7 / shape.h, 0.03);
    face.innerHTML = ornamentHtml(shape, shape.w * fit, shape.h * fit);
  }
  return face;
}
function chooseOrnament(label, key, none, changed) {
  const chosen = exportOptions()[key] || '',
    pick = choice => {
      closeDialog();
      setExportOption(key, choice);
      changed(key);
    },
    again = () => {
      changed(key);
      chooseOrnament(label, key, none, changed);
    },
    tile = (choice, shape, name) =>
      h(
        'button',
        { className: 'ornament-tile' + (choice === chosen ? ' on' : ''), 'aria-pressed': String(choice === chosen), onclick: () => pick(choice) },
        ornamentFace(shape, choice === '' && key === 'sceneBreak' ? exportOptions().sep || '* * *' : ''),
        h('small', {}, name)
      ),
    own = ownOrnaments()
      .map(x => ornamentShape(OWN + x.asset))
      .filter(Boolean);
  openDialog(
    label,
    [
      h(
        'div',
        { className: 'ornament-tiles' },
        none.map(([k, name]) => tile(k, null, name)),
        Object.keys(ORNAMENTS).map(k => tile(k, ornamentShape(k), ORNAMENTS[k].name))
      ),
      h('h4', {}, 'Your own'),
      own.length
        ? h(
            'div',
            { className: 'ornament-tiles' },
            own.map(x =>
              h(
                'div',
                { className: 'ornament-own' },
                tile(x.id, x, x.name),
                h('button', { className: 'small-button', 'aria-label': 'Remove ' + x.name, onclick: () => removeOrnament(x.id, again) }, 'Remove')
              )
            )
          )
        : null,
      h('p', { className: 'muted' }, 'Add an SVG for the sharpest print, or a PNG or JPEG at least 1,200 pixels wide. Skaldry makes it black and trims the empty edges.'),
      h(
        'div',
        { className: 'dact' },
        makeButton('Cancel', closeDialog),
        makeButton('Add a picture\u2026', () =>
          pickFile(async file => {
            try {
              pick(await addOrnament(file));
            } catch (e) {
              toast((e && e.message) || 'That picture could not be added');
            }
          })
        )
      )
    ],
    true
  );
}
// How sharp an added picture prints at the size it has, if that is less than printers ask for.
function ornamentWarning(place) {
  const x = ornamentFor(place);
  if (!x || !x.asset) return '';
  const dots = Math.round(x.pixels / ((x.wide * (exportOptions().bookSize || 11.5)) / 72));
  return dots < 300 ? 'This picture prints at ' + dots + ' dots per inch at this size. Printers ask for 300 or more.' : '';
}
