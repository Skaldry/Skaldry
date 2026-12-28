// Name lists for the name generator. Each group is one culture, and a name always takes its
// first name and surname from the same group.
'use strict';

const nameList = text => text.trim().split(/\s+/);

// Surnames are stored in their masculine form. These give the form used for women.
const russianFeminine = s => (/(ov|ev|in|yn)$/.test(s) ? s + 'a' : s);
const polishFeminine = s => s.replace(/ki$/, 'ka');
const czechFeminine = s =>
  /y$/.test(s)
    ? s.slice(0, -1) + 'a'
    : /a$/.test(s)
      ? s.slice(0, -1) + 'ova'
      : /ek$/.test(s)
        ? s.slice(0, -2) + 'kova'
        : /ec$/.test(s)
          ? s.slice(0, -2) + 'cova'
          : s + 'ova';
const greekFeminine = s =>
  s.replace(/idis$/, 'idou').replace(/os$/, 'ou').replace(/is$/, 'i').replace(/as$/, 'a');
// Old Norse and Icelandic: Haraldsson, Haraldsdottir.
const patronymicFeminine = s => s.replace(/son$/, 'dottir');

const NAME_STYLES = {
  anglo: {
    label: 'English',
    groups: {
      english: {
        label: 'English',
        feminine: nameList(`
          Alice Beatrice Clara Edith Eleanor Florence Grace Harriet Ivy Josephine Margaret Matilda Rose Ruth
          Violet Winifred Ada Adelaide Agatha Agnes Amelia Anne Annabel Arabella Audrey Augusta Barbara
          Bridget Caroline Catherine Cecily Charlotte Constance Cordelia Daisy Dorothy Edna Effie Eliza
          Elizabeth Ella Ellen Elsie Emily Emma Esther Ethel Evelyn Faith Fanny Felicity Frances Georgiana
          Georgina Gertrude Gwendolyn Hannah Hazel Helen Henrietta Hester Hilda Honor Imogen Irene Isabel
          Isadora Jane Janet Jemima Joan Judith Julia Juliet Katherine Kitty Laura Lavinia Leah Lettice
          Lilian Lily Lottie Louisa Lucy Lydia Mabel Madeline Maisie Marian Marjorie Martha Mary Maud May
          Mildred Millicent Miriam Molly Muriel Nancy Nell Olive Olivia Ophelia Pansy Patience Pearl
          Penelope Philippa Phoebe Polly Prudence Rebecca Rosalind Rosamund Sabina Sarah Sophia Susannah
          Sybil Tabitha Theodora Thomasina Ursula Vera Victoria Annie Bertha Blanche Celia Clementine Dinah
          Dora Elinor Eloise Emmeline Estelle Eugenie Flora Freda Gladys Hattie Ida Isobel Jessamine Joyce
          Katharine Leonora Letitia Lorna Mae Margery Marigold Minnie Octavia Peggy Phyllis Primrose Rhoda
          Rosie Sadie Selina Sylvia Temperance Verity Viola Wilma Winnie Alma Amabel Annis Beryl Camilla
          Cora Delia Dulcie Esme Fern Gwen Jocelyn Kathleen Lettie Lucinda Marcia Meredith Opal Rowena Sally
          Thea Tess Willa Hope Joy Lorraine Bess Betsy Charity Clarice Doris Hermione Iris Linnet Mercy
          Myrtle Netta Odette Pamela Adeline Alberta Bella Bernadette Diana Dorcas Ernestine Frederica
          Hettie Honora Jean Keziah Leonie Lucilla Mariana Nettie Sophronia Theresa Wilhelmina
        `),
        masculine: nameList(`
          Albert Arthur Edmund Frederick George Harold Henry Hugh Jasper Leonard Oliver Rupert Thomas Walter
          William Edwin Abel Adrian Alan Alfred Algernon Ambrose Amos Andrew Anthony Archibald Arnold
          Augustus Austin Barnaby Bartholomew Basil Benedict Benjamin Bertram Cecil Cedric Charles
          Christopher Clarence Clement Clifford Colin Conrad Cuthbert Cyril Daniel David Dennis Desmond
          Dominic Donald Douglas Edgar Edward Elias Elijah Ellis Emmett Ernest Eustace Felix Ferdinand
          Francis Gabriel Geoffrey Gerald Gilbert Giles Godfrey Gordon Graham Gregory Guy Harvey Herbert
          Horace Howard Humphrey Jack Jacob James Jeremiah Jeremy John Jonah Jonathan Joseph Joshua Julian
          Kenneth Lawrence Lionel Lucas Malcolm Martin Matthew Maurice Max Miles Montague Nathaniel Neville
          Nicholas Noel Norman Oscar Oswald Patrick Percival Percy Peter Philip Quentin Ralph Raymond
          Reginald Richard Robert Roderick Roger Roland Ronald Rowan Rufus Samuel Sebastian Septimus Silas
          Simon Solomon Stanley Stephen Theodore Timothy Tobias Toby Tristan Victor Vincent Wallace Warren
          Wilfred Winston Abraham Aubrey Baldwin Barnabas Bernard Caspar Cornelius Crispin Dudley Ebenezer
          Elliot Everett Ezra Gideon Harry Hector Ignatius Isaiah Jeffrey Jerome Josiah Kit Lambert Laurence
          Leopold Lewis Linus Lucian Marcus Mark Matthias Merrick Morris Mortimer Ned Nigel Orlando Osborne
          Phineas Reuben Rex Rowland Russell Seymour Sidney Spencer Sylvester Terence Thaddeus Tristram
          Valentine Vernon Wendell Wesley Wilbur Willoughby Alexander Anselm Bram Calvin Clive Dorian Emery
          Frank Leland Lyle Neil Stuart Ted Wyatt
        `),
        surnames: nameList(`
          Ashford Blackwood Carrow Dunmore Ellery Fairfax Hale Hollis Lockwood Marsh Pemberton Radcliffe
          Thorne Wren Whitlock Yardley Abbott Ainsworth Aldridge Allerton Appleby Archer Arkwright Ashby
          Ashworth Atherton Atwood Avery Bailey Baker Banks Barlow Barnes Barrington Bartlett Baxter
          Beaumont Beckett Bennett Bentley Beresford Bingham Birch Bishop Blackburn Blake Blythe Bolton
          Bradford Bramwell Brewster Bridges Brook Brooks Browning Buckley Burton Bywater Caldwell Carlisle
          Carter Cartwright Chambers Chandler Chapman Chatterton Chester Clayton Clifford Colby Cole
          Collingwood Cooper Corbett Cotton Crane Crawley Cromwell Crosby Dalton Darby Davenport Dawson Day
          Denholm Dexter Drake Draper Dudley Easton Eastwood Eaton Elliott Ellison Emerson Everett Farley
          Farrow Fawcett Fenwick Fielding Finch Fisher Fleming Fletcher Ford Forster Fowler Foxley Frost
          Fuller Garland Garrett Gibbs Gilbert Goodwin Gould Grafton Granger Graves Greenwood Gresham Grey
          Hadley Hall Hamilton Harcourt Hardwick Hargreaves Harper Hartley Harwood Hastings Hatherley
          Hawthorne Hayward Heathcote Hewitt Hill Holloway Holt Hunt Hurst Ingram Jarvis Jennings Kemp
          Kendall Kent Kingsley Kirby Knight Lacey Lambert Lane Langley Latimer Lawson Leigh Linton Lister
          Lowell Lyle Maddox Mallory Manning Marlow Marsden Mason Mayhew Meadows Mercer Merriman Middleton
          Milton Moore Morley Mortimer Moss Nash Newell Norris Norton Oakley Ogden Osborne Overton Paget
          Palmer Parker Parrish Paxton Payne Pearce Penrose Perry Pickering Pike Porter Prescott Preston
          Quill Ramsey Randall Ransome Rayner Ridley Rivers Rowe Rowley Russell Rutherford Ryder Sackville
          Salter Sanderson Sawyer Saxon Selby Sexton Shaw Shelby Sherwood Shipley Slater Somerset Spencer
          Stafford Stanhope Stanley Sterling Stokes Stone Stratton Sutton Swift Talbot Tanner Taylor Temple
          Thackeray Thatcher Thornton Thorpe Tilney Tolliver Townsend Tremayne Tucker Turner Underwood Upton
          Vance Wade Wainwright Walker Warburton Ward Warren Waterhouse Webb Webster Wells Wentworth
          Westbrook Whitaker Whitfield Wickham Wilde Willoughby Winslow Winterbourne Woodhouse Woodward
          Worthington Wyatt Yates York Ackroyd Ashcroft Barker Blunt Bramley Brierley Burgess Cawley
          Chalmers Coles Dashwood Elwood Fairweather Ferrars Goodall Hartwell Hebden Holbrook Kettering
          Kimble Lowry Marchbank Netherby Oldfield Pennington Rook Sharpe Smallwood Snow Thistlewood
          Whitmore
        `)
      }
    }
  },
  celtic: {
    label: 'Celtic',
    groups: {
      irish: {
        label: 'Irish',
        feminine: nameList(`
          Aoife Brigid Caoimhe Deirdre Fionnuala Maeve Niamh Orla Saoirse Siobhan Una Ailbhe Aileen Aine
          Aisling Alana Blathnaid Brona Bronagh Caitriona Ciara Clodagh Cliodhna Dearbhla Derval Dervla
          Doireann Eabha Eileen Eimear Eithne Emer Erin Grainne Iseult Mairead Mairin Muirne Nuala Oonagh
          Orfhlaith Riona Roisin Sadhbh Sile Sinead Sorcha Treasa Ailis Bebhinn Caoilfhionn Ciannait Cristin
          Fainche Finola Ide Liadan Muireann Sionainn Talulla Ethna Grania Ita Neasa Aideen Ashling Brenda
          Ciannat Eavan Fidelma Gobnait Ronnat
        `),
        masculine: nameList(`
          Aodhan Bran Cathal Cormac Declan Eamon Lorcan Niall Oisin Ronan Tadhg Aengus Ardal Art Barra
          Bearach Brendan Cairbre Caoimhin Ceallach Cian Ciaran Colm Conal Conan Conn Conor Cuan Daithi
          Diarmuid Donal Donncha Eanna Eoghan Eoin Fearghal Feidhlim Fiachra Finbar Fintan Fionn Garbhan
          Lugh Malachy Mannix Muiris Naoise Odhran Padraig Peadar Ruairi Seamus Sean Seanan Tiernan Aidan
          Cillian Daire Flann Laoghaire Lochlann Manus Riordan Ruadhan Senan Turlough Ultan Colman Dara
          Felim Kevin
        `),
        surnames: nameList(`
          Byrne Callaghan Doyle Fitzgerald Gallagher Kerrigan Mulroney Nolan Quinlan Sheridan Tierney Ahern
          Barry Boyle Brady Breen Brennan Burke Cahill Carey Carroll Casey Cassidy Clancy Coffey Collins
          Connolly Conroy Corcoran Costello Cullen Cummins Daly Delaney Dempsey Devlin Dolan Donnelly
          Donovan Dooley Dowling Duffy Duggan Dunne Egan Farrell Finnegan Flaherty Flanagan Flynn Foley
          Gleeson Grady Hanlon Hannigan Healy Hegarty Hennessy Hogan Horgan Kavanagh Keane Kearney Keegan
          Kelleher Kennedy Kenny Keogh Kilbride Kinsella Lafferty Lalor Lynch Madden Maguire Mahon Malone
          Maloney McCarthy McGrath McKenna McNamara Meagher Moloney Monaghan Mooney Moran Moriarty Mulcahy
          Mulligan Murphy Nagle Noonan O'Brien O'Connell O'Connor O'Donnell O'Dwyer O'Hara O'Keeffe O'Leary
          O'Malley O'Neill O'Reilly O'Shea O'Sullivan Phelan Quigley Quinn Rafferty Regan Rooney Ryan
          Scanlon Sheehan Sweeney Tobin Twomey Whelan
        `)
      },
      scottish: {
        label: 'Scottish',
        feminine: nameList(`
          Eilidh Isla Ailsa Annag Beathag Beitris Catriona Ciorstaidh Curstag Ealasaid Elspeth Euphemia
          Fenella Fiona Floraidh Iona Ishbel Jessie Kirsteen Kirsty Lilias Maighread Mairi Marsali Moira
          Morag Morven Peigi Raonaid Rhona Rona Seonag Seonaid Sheena Shona Sine Teasag Effie Isobel Jean
          Lorna Mhairi Morna Senga Una Agnes Alison Christina Davina Elsbeth Grizel Jinty Kenna Lachina
          Magdalen Muirgheal Nessa Oighrig Robina Sorcha Struana Thomasina Wilma Annabella Catrina Eithne
          Leana Marion
        `),
        masculine: nameList(`
          Calum Ewan Fergus Ailean Alasdair Angus Artair Coinneach Coll Domhnall Dougal Duncan Dughall
          Eachann Fionnlagh Gilleasbuig Gillies Gregor Hamish Iain Lachlan Murdo Ruaraidh Seumas Somerled
          Somhairle Sorley Torcuil Tormod Uisdean Alastair Archibald Blane Callum Cameron Craig Donald Euan
          Finlay Fraser Gavin Gordon Graeme Grant Hector Innes Kenneth Lennox Lorne Magnus Malcolm Neil
          Niven Ross Ruaridh Struan Tavish Torquil Ninian Kester Rab Wallace Crawford Logan Mungo Murray
          Rory
        `),
        surnames: nameList(`
          MacLeod MacAllister MacArthur MacAulay MacBain MacBeth MacCallum MacDonald MacDougall MacDuff
          MacEwan MacFarlane MacGregor MacInnes MacIntyre MacKay MacKenzie MacKinnon MacLachlan MacLaren
          MacLean MacMillan MacNab MacNeil MacPherson MacQueen MacRae MacTavish Buchanan Cameron Campbell
          Drummond Douglas Ferguson Forbes Fraser Gordon Graham Grant Innes Keith Kerr Lennox Leslie Lindsay
          Menzies Munro Murray Ogilvy Robertson Ross Sinclair Stewart Sutherland Urquhart Wallace Abernethy
          Baird Blair Boyd Cochrane Crawford Cunningham Dalgleish Dunbar Erskine Fergusson Gilchrist Guthrie
          Haig Hamilton Hay Kincaid Kirkpatrick Lamont Livingstone Lockhart Maxwell Moffat Montgomery
          Morrison Napier Pollock Ramsay Rankin Scott Shaw Strachan Tennant Wishart Wylie Galbraith
          Johnstone Kennedy Logan MacAskill
        `)
      },
      welsh: {
        label: 'Welsh',
        feminine: nameList(`
          Rhiannon Annwen Bethan Bronwen Cari Carys Ceinwen Delyth Eira Eirlys Elin Enid Eilwen Eryl Ffion
          Gwen Gwenllian Gwyneth Heledd Lleucu Lowri Myfanwy Nesta Nia Rhian Seren Tegan Tegwen Teleri
          Blodwen Cerys Dilys Dwynwen Eurwen Eluned Esyllt Glenys Gwenda Luned Meinir Mererid Nerys Olwen
          Sian Siwan Tangwen Angharad Arianwen Branwen Catrin Elen Ffraid Gwenhwyfar Mair Megan Morfudd Non
          Rhonwen Gwawr Mali Gwladys Elinor Anwen Glesni Haf Llinos Manon Menna Mabli Nest Siani
        `),
        masculine: nameList(`
          Alun Aneurin Bedwyr Berwyn Bleddyn Bryn Cadell Cadfael Cadoc Cadwgan Cai Caradoc Carwyn Cynan
          Dafydd Dai Deiniol Dewi Dyfan Dylan Elis Elwyn Emlyn Emrys Evan Gareth Geraint Gethin Glyn Goronwy
          Gruffydd Gwilym Gwion Gwyn Huw Hywel Idris Ieuan Iestyn Ifor Iolo Iorwerth Islwyn Lleu Llewellyn
          Llyr Macsen Madoc Meical Meirion Meredydd Morgan Myrddin Osian Owain Peredur Pryderi Rhodri
          Rhydian Rhys Sion Taliesin Trefor Tudur Wyn Aled Arwel Cledwyn Dyfrig Emyr Garmon Ianto Tomos
        `),
        surnames: nameList(`
          Bevan Bowen Davies Evans Griffiths Howell Hughes Jenkins Lloyd Llewellyn Morgan Parry Powell Price
          Pritchard Prosser Pugh Rees Vaughan Watkins Williams Jones Owen Gwynne Meredith Pryce Thomas
          Roberts Edwards Lewis Phillips Morris James Harris Rowlands Jarvis Gruffudd Probert Bowden
          Cadwaladr Gethin Gough Hopkin Humphreys Ifans Jeffreys Kemble Madoc Maddock Mostyn Nanney Parri
          Penry Perkins Powys Prydderch Puw Rhydderch Tudor Wynne Beddoe Bellis Bevin Blethyn Cadogan
          Craddock Dafis Eynon Floyd Gittins Gwilliam Hoskins Ithel Jervis Lougher Meyrick Mathias Moyle
          Parfitt Prichard Rhys Trahearn Yorath Gethen Bennion Merrick Pumphrey
        `)
      }
    }
  },
  germanic: {
    label: 'Germanic',
    groups: {
      german: {
        label: 'German',
        feminine: nameList(`
          Adelheid Agathe Alwine Amalie Anja Anke Anneliese Babette Bettina Brigitte Brunhilde Christa Dora
          Edeltraud Elfriede Elke Elsa Else Emma Erika Erna Frieda Friederike Gabriele Gerda Gertrud Gisela
          Greta Gretchen Hannelore Hedwig Heide Heidi Heike Helene Henrike Hermine Hildegard Hilke Ida Ilse
          Imke Inge Irmgard Johanna Josefa Jutta Katharina Klara Leni Liesel Lieselotte Lotte Luise Magda
          Magdalena Margarete Marlene Martha Mathilde Meike Mina Minna Monika Nele Ottilie Paula Petra
          Renate Rosamunde Rosemarie Sabine Sieglinde Silke Sophie Susanne Svenja Theda Theresia Trude Ulla
          Ulrike Ursula Ute Waltraud Walburga Wiebke Wilhelmine Annemarie Beate Christel Elisabeth Emilie
          Frauke Gesa Hanna Henriette Hertha Jana Kerstin Lena Liane Lina Mareike Marga Nina Romy Rosalie
          Thea Wilma Adelinde Cordula Gundula Hiltrud Isolde Kunigunde Mechthild Ortrun Ricarda Rotraud Uta
          Wiltrud Adele Annegret Carola Doris Edda Elvira Gitte Hella Herta Irma Jette Karoline Lene Marthe
          Resi Rike Senta Steffi Tanja Vroni Clementine Dorothea Eleonore Franziska Gudrun Hedda
        `),
        masculine: nameList(`
          Adalbert Albrecht Alois Anselm Anton Armin Arnulf Axel Balthasar Benedikt Bernd Bernhard Berthold
          Burkhard Carsten Christoph Claus Conrad Detlef Dieter Dietrich Eberhard Eckhard Egon Ekkehard Emil
          Engelbert Erich Ernst Erwin Eugen Ewald Falk Ferdinand Florian Franz Friedrich Fritz Georg Gerhard
          Gernot Gottfried Gottlieb Gregor Gunther Gustav Hans Hartmut Hartwig Heiko Heinrich Helmut Hermann
          Horst Hubert Hugo Ingo Jakob Joachim Johann Jonas Jorg Josef Jurgen Kaspar Klaus Konrad Kurt
          Leopold Lorenz Lothar Ludwig Lukas Lutz Manfred Markus Matthias Moritz Nikolaus Norbert Oskar Otto
          Rainer Reinhard Reinhold Rolf Rudolf Siegfried Sigmund Stefan Theodor Thilo Torsten Ulrich Uwe
          Valentin Volker Walther Werner Wilhelm Wolfgang Wolfram Amadeus Arno Benno Bodo Eckart Egbert
          Emmerich Erhard Fabian Gebhard Gerd Hagen Hannes Heino Henning Holger Immanuel Kilian Leonhard
          Malte Mathis Meinhard Ortwin Ottokar Raimund Ruprecht Siegmar Tassilo Theobald Till Vinzenz
          Wendelin Winfried Friedhelm Kuno Meinrad Odo Volkmar Waldemar Wieland Wilfried Fridolin Hasso Jost
          Klemens Konstantin Quirin Vitus Xaver
        `),
        surnames: nameList(`
          Ackermann Adler Albrecht Altmann Bachmann Bader Bauer Baumann Baumgartner Beck Becker Behrens
          Berger Bergmann Beyer Biermann Bischoff Blum Bock Bohm Brandt Braun Brenner Brinkmann Busch
          Dietrich Dorn Ebert Eckert Ehrlich Engel Engelhardt Fischer Fleischer Franke Friedrich Fuchs
          Gartner Geiger Gerber Graf Gross Gruber Haas Hahn Hartmann Hauser Heinemann Heller Herrmann Hess
          Hirsch Hoffmann Hofmann Holzer Horn Huber Jager Jung Kaiser Keller Kessler Kirchner Klein Koch
          Kohler Konig Kraft Kramer Kraus Krause Kruger Kuhn Lang Lange Lehmann Lindner Lorenz Ludwig Maier
          Mann Maurer Mayer Meier Meyer Moller Muller Neumann Oswald Pfeiffer Pohl Reinhardt Richter Ritter
          Roth Sachs Sauer Schafer Scharf Schmidt Schmitt Schneider Scholz Schreiber Schroder Schubert
          Schulz Schulze Schuster Schwarz Seidel Sommer Stark Stein Steiner Strauss Thiel Vogel Vogt Wagner
          Weber Weiss Winkler Winter Wolff Zimmermann Zeller Auerbach Baldauf Blumenthal Bremer Eichhorn
          Falkenberg Feldmann Frey Fromm Gebhardt Grimm Hammer Hecht Hildebrandt Holtz Kappel Kessel
          Lindemann Marquardt Mertens Mohr Nagel Pfister Rademacher Reuter Riedel Rosenthal Schenk Schlegel
          Schwab Sperber Stahl Steinbach Sternberg Tauber Vollmer Wachter Waldmann Weidner Wendt Wiegand
          Winterfeld Ziegler Zoller Altenburg Ammann Brunner Egger Frick Fuhrmann Gasser Hafner Haller
          Kaufmann Kohl Lutz Messner Moser Nussbaum Obermeier Pichler Reiter Rieder Stauffer Trautmann Unger
          Wanner Wenger Wieser Wyss Zollinger Bottcher Dressler Eisler Faber Gerlach Gessner Grunewald
          Hartung Hennig Imhof Kempf Klinger Kretschmer Martens Nadler Opitz Pfaff Rausch Rohde Sattler
          Schott Seeger Siebert Stolz Thoma Ullmann Voss Wendel Wittig Zander
        `)
      },
      dutch: {
        label: 'Dutch',
        feminine: nameList(`
          Femke Fenna Geertje Hendrikje Janneke Jet Lieke Liesbeth Maaike Marieke Marijke Mieke Neeltje
          Saskia Sientje Tineke Trijntje Wilhelmina Willemijn Ymke Aleida Anouk Bente Carlijn Elske Evi
          Fleur Ineke Jolien Lisanne Machteld Marit Noor Roos Sanne Sterre Veerle Anneke Antje Annelies Cato
          Daphne Dieuwke Eline Esmee Floor Froukje Gerda Hanneke Ilse Inge Jikke Joke Josien Karlijn
          Klaartje Lotte Lotje Maartje Mirjam Nienke Renske Rianne Sietske Tessa Tjitske Wendela Wietske
          Yfke Zoe Margriet Mathilde Aafke Berber Elisabeth Femmetje Geesje Grietje Hester
        `),
        masculine: nameList(`
          Adriaan Arjen Bart Bastiaan Cornelis Daan Dirk Floris Gerrit Gijs Hendrik Hidde Joost Joris Koen
          Lieven Maarten Niels Pieter Reinier Rutger Sander Sjoerd Stijn Teun Thijs Willem Wouter Abel Aart
          Anton Arend Barend Bram Casper Coen Diederik Douwe Evert Frans Gerard Huub Jelle Jeroen Jochem Job
          Joep Jurre Kees Klaas Lucas Marijn Matthijs Menno Mink Olof Pepijn Ruben Siebe Stefan Tijmen Tjerk
          Ties Valentijn Victor Vincent Wessel Wiebe Wim Wybren Yorick Ewout Hessel Jan Laurens Lodewijk
          Michiel Okke Roelof Sietse
        `),
        surnames: nameList(`
          Bakker Brouwer Dekker Hendriks Hoekstra Jansen Janssen Kok Kuiper Meijer Mulder Peeters Postma
          Prins Smit Schouten Timmermans Vermeulen Visser Willems Wouters Bosch Dijkstra Heemskerk Molenaar
          Roos Verhoeven Vos Wolters Achterberg Broekhuis Groen Huisman Koster Maas Nijhuis Oosterhout
          Ruiter Schipper Spijker Terpstra Veenstra Wijnberg Zwart Aalbers Blom Bosman Brink Bruins Claassen
          Driessen Evers Gerritsen Haverkamp Hofstra Hoogland Jacobs Keizer Kuipers Lammers Martens Mertens
          Mol Nieuwenhuis Pauw Pronk Ritsema Sanders Scholten Sluiter Snijder Stam Teunissen Tuinstra Valk
          Veen Verbeek Verhagen Vink Vlasman Vonk Westra Wijnen Zijlstra Boersma Dijkman Gerrits Hoogeveen
          Kloosterman Kramer Lubbers Meulenbelt Oudshoorn Rademaker Rietveld Sikkema Stellingwerf Tromp
          Visscher Wesseling Woudstra Ypma Zeeman Baltus Bijl Boon Dam Feenstra Heeringa Jonker Koopman
          Langeveld Meester Nauta Oostra Reitsma Schaap Siersma Steenbergen Terwijn Velthuis Wassenaar
          Wiersma
        `)
      }
    }
  },
  norse: {
    label: 'Norse',
    groups: {
      oldNorse: {
        label: 'Old Norse',
        womanSurname: patronymicFeminine,
        feminine: nameList(`
          Aldis Alof Asa Asgerd Aslaug Astrid Asvor Aud Bera Bergljot Bergthora Borghild Brynhild Dalla Disa
          Freydis Geirrid Gerd Groa Gudny Gudrid Gudrun Gunnhild Gunnvor Gyda Halla Hallbera Hallgerd Hallveig
          Helga Herdis Hild Hildigunn Hlif Hrefna Hrodny Ingibjorg Ingigerd Ingunn Isgerd Jofrid Jorunn Katla
          Kolfinna Oddny Ragnfrid Ragnhild Rannveig Saeunn Signy Sigrid Sigrun Steingerd Steinunn Svanhild
          Svanlaug Thjodhild Thora Thorbjorg Thordis Thorgerd Thorhalla Thorhild Thorkatla Thorunn Thurid Tofa
          Ulfhild Unn Valgerd Vigdis Yngvild Yrsa
        `),
        masculine: nameList(`
          Agnar Ari Arngrim Arnkel Arnor Asbjorn Asgeir Asgrim Asmund Atli Audun Bard Bersi Bjarni Bjorn
          Bodvar Bolli Bork Brand Egil Einar Eirik Erling Eyjolf Eystein Eyvind Finnbogi Flosi Geir Gest Gizur
          Glum Gorm Grettir Grim Gudmund Gunnar Gunnlaug Hakon Halfdan Hall Hallbjorn Halldor Hallfred Harald
          Hauk Havard Helgi Herjolf Hogni Hoskuld Hrafn Hrafnkel Hrapp Hrolf Hrut Illugi Ingimund Ingolf Ivar
          Kalf Kari Ketil Kjartan Kolbein Kolskegg Kormak Leif Ljot Magnus Mord Njal Odd Olaf Onund Orm Ottar
          Ozur Ragnar Rognvald Runolf Saemund Sighvat Sigmund Sigtrygg Sigurd Skapti Skarphedin Skeggi Snorri
          Starkad Steinar Steinthor Sturla Styrmir Svein Teit Thorarin Thorbjorn Thord Thorfinn Thorgeir
          Thorgils Thorgrim Thorir Thorkel Thorleif Thorolf Thorstein Thrain Thrand Tosti Tryggvi Ulf Vagn
          Valgard Vermund Vigfus
        `),
        surnames: nameList(`
          Arason Arngrimsson Arnkelsson Arnorsson Asbjarnarson Asgeirsson Asgrimsson Asmundarson Atlason
          Audunarson Bardarson Bjarnarson Bodvarsson Bollason Brandsson Egilsson Einarsson Eiriksson
          Erlingsson Eyjolfsson Eysteinsson Eyvindarson Finnbogason Flosason Geirsson Gestsson Gizurarson
          Glumsson Gormsson Grimsson Gudmundarson Gunnarsson Gunnlaugsson Hakonarson Halfdanarson Halldorsson
          Hallfredarson Hallsson Haraldsson Hauksson Havardarson Helgason Herjolfsson Hognason Hoskuldsson
          Hrafnkelsson Hrafnsson Hrappsson Hrolfsson Hrutsson Illugason Ingimundarson Ingolfsson Ivarsson
          Kalfsson Karason Ketilsson Kjartansson Kolbeinsson Kormaksson Leifsson Ljotsson Magnusson Njalsson
          Oddsson Olafsson Onundarson Ormsson Ottarsson Ozurarson Ragnarsson Rognvaldsson Runolfsson
          Saemundarson Sighvatsson Sigmundarson Sigtryggsson Sigurdarson Skallagrimsson Skaptason Skeggjason
          Skulason Snorrason Starkadarson Steinarsson Steinthorsson Sturluson Sveinsson Teitsson Thorarinsson
          Thorbjarnarson Thordarson Thorfinnsson Thorgeirsson Thorgilsson Thorgrimsson Thorisson Thorkelsson
          Thorleifsson Thorolfsson Thorsteinsson Thrainsson Thrandarson Tryggvason Ulfsson Vagnsson
          Valgardsson Vermundarson Vigfusson
        `)
      },
      danish: {
        label: 'Danish',
        feminine: nameList(`
          Aase Abelone Agnete Alberte Amalie Ane Anette Anna Anne Asta Astrid Benedikte Birgit Birgitte Birthe
          Bodil Caroline Cathrine Cecilie Charlotte Clara Dagmar Dagny Ditte Dorthe Ebba Edel Ella Ellen Else
          Emilie Esther Estrid Eva Freja Frida Gerda Grethe Gudrun Hanne Hedvig Helle Henriette Iben Ida Inge
          Ingeborg Inger Jette Johanne Josefine Julie Jytte Karen Karin Katrine Kirsten Kirstine Laerke Lene
          Lis Lisbeth Lise Lone Lotte Lykke Maja Maren Margrethe Marianne Marie Mathilde Merete Mette Mille
          Nanna Nina Pernille Petrine Pia Ragnhild Rigmor Rikke Sanne Sidsel Signe Sille Sine Sofie Stine
          Susanne Thea Thyra Tine Tove Trine Ulla Vibeke Vigga
        `),
        masculine: nameList(`
          Aage Aksel Albert Anders Anker Arne Asger Asmus Bent Bertel Birger Bjarke Bo Borge Carl Carsten
          Christen Christian Claus Ditlev Ebbe Egon Ejler Ejnar Emil Erik Esben Flemming Folmer Frederik Frode
          Gert Gorm Gregers Gunnar Hans Harald Helge Hemming Henning Henrik Herluf Holger Ib Iver Jakob Jens
          Jeppe Jesper Johannes Jorgen Jorn Kaj Kasper Keld Kim Kjeld Klaus Knud Kristian Lars Lasse Lauge
          Laurits Leif Mads Magnus Malthe Mikkel Mogens Morten Niels Nikolaj Ole Oluf Otto Ove Palle Peder
          Peter Poul Preben Rasmus Rune Soren Steen Sten Svend Tage Terkel Thorkild Thorvald Toke Torben
          Troels Uffe Ulrik Vagn Valdemar Verner Viggo Villads Villy
        `),
        surnames: nameList(`
          Aagaard Abildgaard Abrahamsen Andersen Andreasen Bach Bang Bech Bendtsen Berthelsen Bisgaard Bjerre
          Bjerregaard Bonde Brandt Bruun Buch Christensen Christiansen Clausen Dahl Dalgaard Dam Damgaard
          Davidsen Ditlevsen Enevoldsen Eriksen Eskildsen Frandsen Frederiksen Friis Gade Gregersen Hald
          Hansen Hedegaard Henriksen Hjort Hoj Holm Holst Hougaard Iversen Jacobsen Jensen Jepsen Jespersen
          Jorgensen Juhl Justesen Juul Kjaer Kjaergaard Kjeldsen Klausen Knudsen Kofoed Kristensen Krog Krogh
          Kruse Lassen Lauridsen Lauritsen Laursen Lind Lorentzen Lund Lundgaard Madsen Mathiesen Mikkelsen
          Mogensen Moller Mortensen Munk Nielsen Nissen Norgaard Nygaard Olesen Ostergaard Overgaard Pedersen
          Petersen Poulsen Rasmussen Ravn Riis Schmidt Schou Simonsen Skov Skovgaard Sondergaard Sorensen
          Steffensen Svendsen Therkildsen Thomsen Thygesen Toft Ulriksen Vestergaard Villadsen Vinther
          Westergaard Winther
        `)
      },
      icelandic: {
        label: 'Icelandic',
        womanSurname: patronymicFeminine,
        feminine: nameList(`
          Adalbjorg Agnes Andrea Anna Arna Arndis Arny Asdis Asgerdur Asta Audur Birna Bjorg Bjork Bryndis
          Brynhildur Brynja Dagbjort Dagny Dora Edda Elin Elisabet Elva Embla Erla Erna Eva Eydis Eyglo Eyrun
          Frida Fridrika Gerdur Gudbjorg Gudlaug Gudny Gudrun Gunnhildur Gyda Halldora Hanna Heida Heidrun
          Helga Herdis Hildur Hjordis Holmfridur Hrafnhildur Hrefna Hronn Hulda Ingibjorg Ingunn Iris Johanna
          Jona Jonina Jorunn Katla Katrin Kolbrun Kristin Kristjana Lara Lilja Lovisa Margret Maria Olof Osk
          Ragna Ragnheidur Ragnhildur Rakel Rosa Runa Saeunn Salka Salome Sigridur Sigrun Sigurbjorg Soffia
          Solrun Solveig Steinunn Svala Svanhildur Svava Thora Thorbjorg Thordis Thorgerdur Thorhildur Thorunn
          Thuridur Unnur Valdis Valgerdur Vigdis Yrsa
        `),
        masculine: nameList(`
          Adalsteinn Agust Andri Ari Arnar Arni Arnor Aron Asgeir Asgrimur Atli Baldur Baldvin Benedikt Birgir
          Birkir Bjarki Bjarni Bjorgvin Bjorn Bragi Brynjar Dadi Dagur David Eggert Egill Einar Eirikur Elias
          Elvar Erlendur Erlingur Eythor Finnur Fridrik Geir Gisli Grimur Gudjon Gudlaugur Gudmundur Gunnar
          Gunnlaugur Gylfi Hafthor Halldor Hallgrimur Hannes Haraldur Haukur Heimir Helgi Hermann Hilmar
          Hjalti Hjortur Hlynur Hordur Hrafn Hreinn Ingi Ingolfur Ingvar Isak Ivar Jakob Jon Jonas Julius Kari
          Karl Ketill Kjartan Kolbeinn Kristinn Kristjan Larus Logi Magnus Matthias Oddur Ofeigur Olafur Omar
          Orri Oskar Ottar Pall Petur Ragnar Reynir Runar Saevar Sigfus Sighvatur Sigmundur Sigurbjorn
          Sigurdur Sigurjon Skuli Snorri Stefan Steinar Steinn Steinthor Sturla Sveinn Teitur Thorarinn
          Thorbergur Thordur Thorgeir Thorir Thorlakur Thormodur Thorsteinn Thrainn Throstur Tomas Torfi
          Tryggvi Ulfar Valdimar Valur Vidar Vigfus Vilhjalmur
        `),
        surnames: nameList(`
          Adalsteinsson Agustsson Andrason Arason Arnarson Arnason Arnorsson Asgeirsson Asgrimsson Atlason
          Baldursson Baldvinsson Benediktsson Birgisson Bjarkason Bjarnason Bjorgvinsson Bjornsson Bragason
          Brynjarsson Dadason Dagsson Davidsson Eggertsson Egilsson Einarsson Eiriksson Eliasson Erlendsson
          Erlingsson Eythorsson Finnsson Fridriksson Geirsson Gislason Grimsson Gudjonsson Gudlaugsson
          Gudmundsson Gunnarsson Gunnlaugsson Gylfason Hafthorsson Halldorsson Hallgrimsson Hannesson
          Haraldsson Hardarson Hauksson Heimisson Helgason Hermannsson Hilmarsson Hjaltason Hjartarson
          Hlynsson Hrafnsson Hreinsson Ingason Ingolfsson Ingvarsson Isaksson Ivarsson Jakobsson Jonasson
          Jonsson Juliusson Karason Karlsson Ketilsson Kjartansson Kolbeinsson Kristinsson Kristjansson
          Larusson Logason Magnusson Matthiasson Oddsson Ofeigsson Olafsson Omarsson Orrason Oskarsson
          Ottarsson Palsson Petursson Ragnarsson Reynisson Runarsson Saevarsson Sigfusson Sighvatsson
          Sigmundsson Sigurbjornsson Sigurdsson Sigurjonsson Skulason Snorrason Stefansson Steinarsson
          Steinthorsson Sturluson Sveinsson Teitsson Thorarinsson Thorbergsson Thordarson Thorgeirsson
          Thorisson Thorlaksson Thormodsson Thorsteinsson Thrainsson Thrastarson Tomasson Torfason Tryggvason
          Ulfarsson Valdimarsson Valsson Vidarsson Vigfusson Vilhjalmsson
        `)
      },
      norwegian: {
        label: 'Norwegian',
        feminine: nameList(`
          Aagot Aase Aashild Aasta Alfhild Anne Aslaug Astrid Aud Audhild Bente Bergljot Berit Birgit Bjorg
          Bodil Borghild Borgny Brit Brita Cecilie Dagny Dagrun Eldbjorg Eldrid Elin Eline Ellinor Else Embla
          Froydis Gerd Gjertrud Gro Gry Gudrun Gunhild Gunnbjorg Gunvor Guri Haldis Hallfrid Hanne Hedda Hege
          Helga Henriette Hilde Hjordis Idun Inger Ingfrid Ingrid Ingrun Ingunn Ingvild Jorid Jorunn Kaja Kari
          Kjersti Kristin Laila Liv Live Lovise Magna Magnhild Maren Margit Marit Marte Nora Norunn Oda Oddny
          Oddrun Ragna Ragnhild Randi Rannveig Reidun Sigrid Sigrun Silje Siri Sissel Siv Solbjorg Solfrid
          Solrun Solveig Sunniva Sylvi Synne Synnove Tiril Tone Tonje Tora Torborg Tordis Torgerd Torhild
          Torill Torunn Tove Turi Turid Tuva Unni Vibeke Vigdis Vilde Wenche
        `),
        masculine: nameList(`
          Aksel Amund Anders Are Arild Arne Arnfinn Asbjorn Asle Atle Audun Bard Bendik Birger Bjarne Bjorn
          Dag Dagfinn Eilert Eilif Einar Eindride Eirik Eivind Elling Endre Erlend Erling Espen Even Finn
          Fredrik Fridtjof Frode Gard Gaute Geir Gisle Gudbrand Gunnar Gunnstein Gunnulf Guttorm Haakon
          Hallgeir Halvard Halvor Harald Havard Helge Henrik Herleif Idar Ingebrigt Ivar Jarle Jens Joar Jon
          Jostein Kare Ketil Kjell Kjetil Knut Kolbjorn Lars Leidulf Leif Lodin Magne Magnus Morten Njal Odd
          Oddbjorn Oddvar Ola Olav Oystein Oyvind Pal Per Ragnar Reidar Roald Roar Rolf Rune Sigbjorn Sigurd
          Sigvald Sindre Sivert Skjalg Skule Snorre Stein Steinar Steinulf Stian Svein Sveinung Sverre Terje
          Tor Toralf Torbjorn Tore Torfinn Torgeir Torkil Torleif Tormod Torolf Torstein Torvald Trond Trygve
          Ulf Vebjorn Vegard Vemund Vetle Vidar Yngvar Yngve
        `),
        surnames: nameList(`
          Aalberg Aasen Aker Andersen Arnesen Aune Bakke Bakken Berg Berge Bergersen Bergh Berntsen Birkeland
          Bjerke Bjornstad Bratt Brekke Dahl Dahle Dalen Edvardsen Eide Einarsen Ellingsen Elvestad Engelsen
          Engen Enger Eriksen Evensen Fjeld Fjeldstad Fjell Fjellheim Fjellstad Flaten Foss Fosse Fredriksen
          Gaarder Gjerde Gran Grande Grimstad Gundersen Haaland Haga Hagen Hagland Halvorsen Haraldsen Haug
          Hauge Haugen Hegg Helgesen Helland Hjelm Hoel Hoff Hogstad Holte Hovde Hovden Hovland Ingebretsen
          Isaksen Iversen Jahr Jakobsen Johansen Karlsen Kleppe Knutsen Kolstad Kristiansen Kvale Kvam Kvamme
          Larsen Lie Lien Lunde Lundeby Lyng Magnussen Mjelde Moe Moen Myhre Myklebust Naess Nesse Nilsen
          Nordahl Nordberg Nordvik Nygard Nyhus Nyland Olafsen Olsen Opsahl Ostby Ottesen Paulsen Pettersen
          Ramberg Rindal Ringstad Rognstad Rolfsen Rosseland Rud Saether Sandvik Seland Sigurdsen Skaar Skjold
          Skog Solberg Solheim Sollid Sorlie Stavik Steen Steinsland Stene Storm Strand Strom Stromstad Sund
          Sunde Tangen Thorsen Thorvaldsen Tofte Tollefsen Torgersen Torvik Tveit Tveiten Ulland Ulstein
          Ulvang Valen Vang Vatne Vestby Vik Viken Vinje Voll Wahl Wiik Wold
        `)
      },
      swedish: {
        label: 'Swedish',
        feminine: nameList(`
          Agda Agneta Alva Anna Annika Asa Astrid Barbro Berit Birgitta Britt Britta Cajsa Carin Cecilia
          Dagmar Ebba Edla Elin Elsa Emma Erika Ester Estrid Eva Frida Gerda Greta Gudrun Gun Gunborg Gunilla
          Gunvor Hanna Hedvig Helena Hillevi Hilma Ida Inga Ingeborg Ingegerd Inger Ingrid Jonna Karin
          Katarina Kerstin Klara Kristina Lena Linnea Lisa Lisbet Lova Lovisa Maja Malin Margareta Marta
          Matilda Moa Mona Nanna Pernilla Ragnhild Rigmor Ronja Saga Sanna Selma Signe Sigrid Siri Siv Sofia
          Solveig Stina Svea Sylvia Tilda Tora Tove Tuva Tyra Ulla Ulrika Valborg Vanja Vendela Vera Viveka
          Wilma Ylva
        `),
        masculine: nameList(`
          Ake Albin Alf Algot Allan Alvar Anders Anton Anund Arne Arvid Assar Axel Bengt Bertil Birger Bjorn
          Bo Borje Bror Claes Dag Einar Elis Elof Emil Erik Erland Eskil Evert Filip Folke Fredrik Goran Gosta
          Gunnar Gustaf Gustav Hakan Hampus Hans Harald Harry Helge Henning Henrik Hjalmar Holger Hugo Inge
          Ingemar Ingvar Isak Ivar Jan Jarl Jerker Johan Jonas Jorgen Karl Kjell Klas Knut Lage Lars Leif
          Lennart Linus Ludvig Magnus Marten Mats Nils Ola Olle Olof Orjan Ossian Osten Ove Par Per Ragnar
          Roland Rolf Rune Rutger Sigvard Sixten Solve Staffan Stellan Sten Stig Sture Sune Svante Sven Tage
          Torbjorn Tord Tore Torsten Ture Ulf Uno Urban Valdemar Valter Verner Vidar Viggo Viktor Vilhelm
          Yngve
        `),
        surnames: nameList(`
          Ahlberg Ahlgren Akerlund Alm Almqvist Andersson Arvidsson Asplund Backstrom Bengtsson Berglund
          Bergman Bergqvist Bergstrom Bjorklund Blom Boman Borg Bostrom Carlsson Dahlberg Dahlgren Dahlin
          Dahlqvist Danielsson Edlund Ek Ekberg Ekdahl Eklof Eklund Ekman Ekstrom Eliasson Engberg Engdahl
          Engstrom Eriksson Fagerlund Falk Forsberg Fransson Frisk Granberg Gronlund Gunnarsson Gustafsson
          Hakansson Hallberg Hallgren Hammar Hedberg Hedlund Hedman Hellberg Hellstrom Henriksson Hermansson
          Holmberg Holmgren Hult Isaksson Ivarsson Jakobsson Jansson Johansson Jonsson Karlsson Knutsson Kvist
          Larsson Lindahl Lindberg Lindblom Lindell Lindgren Lindholm Lindqvist Lindstrom Lindvall Ljung
          Ljungberg Lofgren Lundberg Lundgren Lundqvist Magnusson Mattsson Nilsson Norberg Nordin Nordlund
          Nordqvist Nordstrom Nyberg Nystrom Olofsson Olsson Ostberg Ostlund Persson Pettersson Rosen Rydberg
          Sahlin Samuelsson Sandberg Sandstrom Sjoberg Sjogren Sjostrom Skoglund Soderberg Soderlund Stenberg
          Stenstrom Strandberg Stromberg Sundberg Sundqvist Svensson Torkelsson Tornqvist Wallin Wennberg
          Westberg Wikstrom
        `)
      }
    }
  },
  slavic: {
    label: 'Slavic',
    groups: {
      russian: {
        label: 'Russian',
        womanSurname: russianFeminine,
        feminine: nameList(`
          Anastasia Anna Alina Alla Darya Ekaterina Galina Inna Irina Kira Ksenia Larisa Lidia Lyudmila
          Marina Nadezhda Natalia Nina Olga Polina Raisa Svetlana Sofya Tamara Tatiana Vera Viktoria Yelena
          Yevgenia Yulia Zhanna Zinaida Zoya Margarita Lyubov Varvara Vasilisa Arina Evdokia Klavdia
          Antonina Agrafena Valeria Yekaterina
        `),
        masculine: nameList(`
          Aleksandr Aleksei Anatoly Andrei Arkady Artem Boris Daniil Denis Dmitri Fyodor Gennady Georgy Gleb
          Grigory Igor Ilya Ivan Kirill Konstantin Lev Leonid Maksim Matvei Mikhail Nikita Nikolai Oleg
          Pavel Pyotr Ruslan Semyon Sergei Stanislav Timofei Vadim Valery Vasily Vitaly Vladimir Vyacheslav
          Yakov Yegor Yevgeny Yuri
        `),
        surnames: nameList(`
          Ivanov Smirnov Kuznetsov Popov Vasiliev Petrov Sokolov Mikhailov Novikov Fedorov Morozov Volkov
          Alekseev Lebedev Semenov Egorov Pavlov Kozlov Stepanov Nikolaev Orlov Andreev Makarov Nikitin
          Zakharov Zaitsev Solovyov Borisov Yakovlev Grigoriev Romanov Vorobyov Sergeev Kuzmin Frolov
          Aleksandrov Dmitriev Korolev Gusev Kiselev Ilyin Maksimov Polyakov Sorokin Vinogradov Belov
          Antonov Tarasov Zhukov Baranov Filippov Komarov Davydov Belyaev Gerasimov Bogdanov Osipov Sidorov
          Matveev Titov Markov Krylov Kulikov Karpov Vlasov
        `)
      },
      ukrainian: {
        label: 'Ukrainian',
        feminine: nameList(`
          Bohdana Daryna Halyna Hanna Iryna Khrystyna Kateryna Lesya Liliya Lyudmyla Marichka Maryna Mariya
          Myroslava Nadiya Nataliya Oksana Olena Olesya Orysia Roksolana Solomiya Svitlana Tetiana Ulyana
          Vira Yaryna Yevheniya Zlata Zoryana Larysa Vasylyna Stefaniya Ivanna Yaroslava Oleksandra
          Valentyna Bozhena Uliana Myrosia Nataliia
        `),
        masculine: nameList(`
          Andriy Bohdan Borys Danylo Dmytro Fedir Hryhoriy Ihor Kostiantyn Maksym Marko Mykhailo Mykola
          Myroslav Nazar Oleh Oleksandr Oleksiy Ostap Pavlo Petro Rostyslav Serhiy Stepan Taras Vasyl
          Volodymyr Vsevolod Yevhen Yuriy Zakhar Arsen Denys Hnat Kyrylo Matviy Orest Svyatoslav Tymofiy
          Vitaliy Yosyp Ivan
        `),
        surnames: nameList(`
          Shevchenko Kovalenko Bondarenko Tkachenko Kravchenko Oliynyk Shevchuk Koval Polishchuk Bondar
          Tkachuk Moroz Marchenko Lysenko Rudenko Savchenko Petrenko Klymenko Pavlenko Kravets Kuzmenko
          Ponomarenko Kharchenko Melnyk Boyko Kovalchuk Sydorenko Levchenko Karpenko Vasylenko Romanenko
          Hrytsenko Zinchenko Ostapenko Yakovenko Nazarenko Fedorenko Didenko Prokopenko Kostenko Danylenko
          Hnatyuk Stetsenko Honchar Kushnir Panchenko Prykhodko Demchenko Yurchenko Lytvyn Skoryk Symonenko
          Holub Kozak Ruban Sirko Bilyk Dmytruk Savchuk Vakulenko Zhuk Melnychuk Nesterenko Ivanenko Fedoruk
          Kyrylenko Bilous Shapoval
        `)
      },
      polish: {
        label: 'Polish',
        womanSurname: polishFeminine,
        feminine: nameList(`
          Agata Agnieszka Aleksandra Alicja Aniela Barbara Beata Bozena Danuta Dorota Edyta Elzbieta Ewa
          Grazyna Halina Iwona Izabela Jadwiga Joanna Jolanta Justyna Kamila Karolina Katarzyna Kinga
          Krystyna Lucja Malgorzata Marta Marzena Monika Patrycja Renata Roza Stanislawa Sylwia Urszula
          Wanda Weronika Wiktoria Zofia Zuzanna Bronislawa Celina Genowefa
        `),
        masculine: nameList(`
          Adam Aleksander Andrzej Antoni Bartosz Bogdan Boleslaw Bronislaw Czeslaw Dariusz Dominik Filip
          Grzegorz Henryk Jacek Jakub Janusz Jaroslaw Jerzy Jozef Kacper Kazimierz Krzysztof Leszek Lukasz
          Maciej Mariusz Mateusz Michal Mieczyslaw Mikolaj Pawel Piotr Przemyslaw Radoslaw Rafal Ryszard
          Slawomir Szymon Tadeusz Tomasz Witold Wladyslaw Wojciech Zbigniew Zygmunt Ignacy
        `),
        surnames: nameList(`
          Nowak Kowalski Wisniewski Wojcik Kowalczyk Kaminski Lewandowski Zielinski Szymanski Wozniak
          Dabrowski Kozlowski Jankowski Mazur Kwiatkowski Krawczyk Piotrowski Grabowski Nowakowski Pawlowski
          Michalski Nowicki Adamczyk Dudek Zajac Wieczorek Jablonski Krol Majewski Olszewski Jaworski Wrobel
          Malinowski Pawlak Witkowski Walczak Stepien Gorski Rutkowski Michalak Sikora Ostrowski Baran Duda
          Szewczyk Tomaszewski Pietrzak Marciniak Wroblewski Zalewski Jakubowski Jasinski Zawadzki Sadowski
          Chmielewski Wlodarczyk Borkowski Czarnecki Sawicki Sokolowski Kubiak Maciejewski Wilk Kalinowski
          Lis Wysocki
        `)
      },
      czech: {
        label: 'Czech',
        womanSurname: czechFeminine,
        feminine: nameList(`
          Alena Anezka Dana Eliska Eva Hana Helena Irena Ivana Jana Jarmila Jitka Katerina Klara Lenka
          Libuse Lucie Ludmila Marketa Marie Martina Michaela Milada Milena Pavla Petra Radka Ruzena Sarka
          Simona Tereza Vendula Veronika Vlasta Zdenka Zuzana Blanka Bohumila Jindriska Kveta Libena
          Miroslava Stepanka Dagmar
        `),
        masculine: nameList(`
          Ales Antonin Bohumil Bohuslav Bretislav Dalibor Frantisek Ivo Jaromir Jaroslav Jindrich Jiri Josef
          Karel Ladislav Lubomir Lubos Lukas Matej Milan Miloslav Miroslav Ondrej Otakar Petr Premysl Radek
          Radim Rudolf Stepan Svatopluk Tomas Vaclav Vit Vojtech Zbynek Zdenek Zikmund Libor Kamil Bedrich
          Vratislav Oldrich
        `),
        surnames: nameList(`
          Novak Svoboda Novotny Dvorak Cerny Prochazka Kucera Vesely Horak Nemec Pokorny Marek Pospisil
          Hajek Kral Jelinek Ruzicka Benes Fiala Sedlacek Dolezal Zeman Kolar Navratil Cermak Vanek Urban
          Blazek Kriz Kovar Kratochvil Bartos Vlcek Polak Musil Kopecky Simek Konecny Maly Holub Stastny
          Stepanek Kadlec Dostal Soukup Marsik Sykora Mares Valenta Moravec Tichy Kubicek Vavra Hruby Zak
          Matousek Pesek Hlavacek Bures Janda Skala Bednar Vacek Rehak Ptacek Kohout Kubat Danek Liska Hanak
        `)
      },
      southSlavic: {
        label: 'Serbian, Croatian and Slovene',
        feminine: nameList(`
          Ana Anica Biljana Bojana Branka Danica Dragana Gordana Ivana Jadranka Jasmina Jelena Jovana
          Katarina Ljiljana Ljubica Marija Maja Milica Mirjana Natasa Nevena Olivera Radmila Ruzica Sanja
          Slavica Snezana Sonja Svetlana Tamara Tijana Vesna Vida Zorana Zorica Dunja Iskra Kosara Mila Neda
          Stana Zlata Desanka Mara
        `),
        masculine: nameList(`
          Aleksandar Andrija Bojan Branimir Branko Darko Dejan Dragan Dusan Goran Ivo Jovan Kresimir Lazar
          Luka Marko Milan Milos Miodrag Mirko Nebojsa Nemanja Nikola Ognjen Petar Predrag Radomir Slavko
          Srdjan Stjepan Tihomir Tomislav Uros Vladan Vuk Zarko Zdravko Zoran Zvonimir Danilo Dimitrije
          Djordje Ilija Ivica Josip Nenad Pavle Stevan Vojislav
        `),
        surnames: nameList(`
          Jovanovic Petrovic Nikolic Markovic Djordjevic Stojanovic Ilic Stankovic Pavlovic Popovic Zivkovic
          Todorovic Kovacevic Lazic Simic Tomic Ristic Kostic Mitrovic Savic Lukic Jankovic Vasic Horvat
          Kovac Babic Maric Juric Knezevic Vukovic Matic Bozic Blazevic Grgic Kralj Tomasevic Perkovic
          Vidovic Rukavina Sostaric Baric Brkic Cvitanovic Dragic Filipovic Galic Ivancic Klaric Lovric
          Mandic Petric Vlahovic Zupan Mlakar Kos Potocnik Golob Vidmar Bizjak Hribar Kovacic Krajnc Rozman
          Sever Turk Lesjak Dolenc
        `)
      }
    }
  },
  mediterranean: {
    label: 'Mediterranean',
    groups: {
      italian: {
        label: 'Italian',
        feminine: nameList(`
          Alessia Chiara Daria Giulia Livia Paola Serena Valentina Lucia Elena Adriana Agata Alessandra
          Antonella Arianna Benedetta Bianca Carlotta Cecilia Cinzia Concetta Costanza Domenica Elisabetta
          Federica Filomena Fiorella Flavia Francesca Gaia Gemma Gianna Ilaria Ludovica Maddalena Margherita
          Mirella Ornella Patrizia Raffaella Rosella Silvana Simona Tiziana Viviana Ambra Annunziata Assunta
          Azzurra Brunella Clelia Donatella Fiamma Graziella Iolanda Isotta Loredana Marzia Nicoletta Orsola
          Rosaria Vittoria Teodora Lavinia Allegra Beatrice Giovanna
        `),
        masculine: nameList(`
          Alessandro Cosimo Dario Emilio Fabio Lorenzo Matteo Nico Stefano Adriano Agostino Aldo Ambrogio
          Angelo Benedetto Bruno Carlo Cesare Claudio Corrado Cristiano Damiano Daniele Davide Domenico
          Donato Edoardo Elio Enrico Enzo Ezio Federico Filippo Flavio Francesco Gabriele Giacomo Gianluca
          Gino Giorgio Giovanni Giulio Giuseppe Guido Ignazio Jacopo Leonardo Leone Lucio Luigi Marcello
          Marco Massimo Mauro Michele Paolo Pasquale Piero Pietro Raimondo Riccardo Rocco Salvatore Samuele
          Saverio Silvio Simone Tiziano Tobia Tommaso Ugo Umberto Valerio Vincenzo Vito Gaetano Gennaro
          Ottavio Sebastiano Zaccaria
        `),
        surnames: nameList(`
          Bellini Ferrante Lombardi Marino Rinaldi Costa Abate Accardi Amato Arena Barone Basile Benedetti
          Bianchi Bonetti Borrelli Bruno Caputo Caruso Cattaneo Cavalli Colombo Conti Esposito Fabbri Farina
          Ferrari Ferraro Fiore Fontana Gallo Gatti Gentile Giordano Greco Leone Longo Mancini Mancuso
          Marchetti Martinelli Moretti Negri Orsini Pace Pagano Palmieri Parisi Pellegrini Piazza Puglisi
          Ricci Rizzo Romano Rossi Russo Salvi Santoro Sartori Testa Villani Vitale Zanetti Battaglia
          Belmonte Benvenuti Calabrese Capello Carbone Castellano Ciampi Corsi Ferrara Filippi Galli Grasso
          Guerra Lanza Lazzari Lombardo Luciani Mariani Martini Mazza Messina Monti Neri Palumbo Ricciardi
          Riva Rizzi Rossetti Sala Serra Sorrentino Valentini Vitali Zanella Albanese Donati Marchesi
          Ruggiero Spina Tedesco D'Angelo D'Amico
        `)
      },
      spanish: {
        label: 'Spanish',
        feminine: nameList(`
          Beatriz Ines Lucia Marisol Elena Valentina Adela Alba Amparo Anabel Blanca Camila Carmen Catalina
          Celeste Consuelo Dolores Esperanza Fernanda Gabriela Graciela Guadalupe Inmaculada Jimena Josefina
          Laia Leticia Lola Lorena Luz Macarena Mercedes Milagros Montserrat Nerea Nieves Nuria Paloma Pilar
          Raquel Rocio Rosalia Rosario Soledad Teresa Ximena Aitana Ainhoa Begona Carolina Encarna Estela
          Eulalia Itziar Maite Maribel Martina Natividad Paz Remedios Socorro Yolanda Lourdes Marina Manuela
        `),
        masculine: nameList(`
          Joaquin Rafael Tomas Adolfo Alejandro Alfonso Alonso Alvaro Andres Armando Arturo Baltasar
          Bartolome Carlos Diego Esteban Felipe Fernando Gaspar Gerardo Gonzalo Guillermo Ignacio Iker Inigo
          Javier Jorge Leandro Luis Manuel Miguel Nicolas Pablo Pedro Ramon Raul Ricardo Rodrigo Ruben
          Santiago Sergio Vicente Xavier Agustin Amador Benicio Calixto Clemente Emiliano Gervasio Horacio
          Lazaro Lisandro Marcos Octavio Patricio Ramiro Rogelio Tadeo Ulises Hernan Jaime Mateo Ernesto
        `),
        surnames: nameList(`
          Navarro Ortega Serrano Vidal Albero Galvan Aguilar Alvarez Arias Avila Bernal Bustos Caballero
          Calvo Campos Cano Cardona Carrera Castillo Castro Cervantes Cordero Cortes Crespo Cruz Delgado
          Diaz Dominguez Duran Espinosa Estrada Fernandez Fuentes Garcia Gomez Guerrero Guzman Herrera
          Hidalgo Ibarra Iglesias Leon Lopez Lozano Lucero Marin Marquez Medina Mendez Mendoza Molina
          Montalvo Morales Moreno Nunez Pastor Perez Ponce Prieto Ramirez Ramos Rios Robles Romero Rubio
          Ruiz Salazar Sanchez Soler Soto Torres Valdez Vargas Vega Velasco Zamora Acosta Alonso Aranda
          Arroyo Benitez Bravo Cabrera Carrasco Contreras Escobar Figueroa Gallardo Gil Ibanez Lara Luna
          Maldonado Miranda Montes Mora Ochoa Pacheco Padilla Paredes Quiroga Rivas Rojas Sandoval Suarez
          Toledo Urrutia Valencia Varela Zapata
        `)
      },
      portuguese: {
        label: 'Portuguese',
        feminine: nameList(`
          Joana Leonor Madalena Mariana Rafaela Filipa Margarida Rosa Catarina Sara Daniela Alexandra
          Antonia Ines Beatriz Benedita Iria Matilde Carolina Teresa Lucia Rita Ana Sofia Clara Laura Helena
          Marta Isabel Constanca Vitoria Leticia Gabriela Adelaide Alice Aurora Bianca Diana Fernanda Graca
          Jacinta Luisa Mafalda Olivia Patricia Raquel Sonia Tatiana Vera Yara
        `),
        masculine: nameList(`
          Afonso Duarte Fabricio Goncalo Joao Rui Tiago Vasco Antonio Bernardo Diogo Eduardo Francisco
          Guilherme Henrique Joaquim Jorge Lourenco Manuel Martim Miguel Nuno Paulo Pedro Rafael Ricardo
          Rodrigo Salvador Sebastiao Simao Tomas Vicente Andre Artur Bruno Caetano Fernao Gaspar Hugo
          Leonardo Lucas Mateus Renato Sergio Tobias Valter Xavier
        `),
        surnames: nameList(`
          Costa Almeida Azevedo Barbosa Barros Cardoso Carvalho Coelho Cunha Faria Ferreira Freitas Lima
          Lopes Machado Magalhaes Matos Monteiro Moura Nogueira Oliveira Pinheiro Ribeiro Rocha Sousa
          Teixeira Vieira Pereira Pinto Santos Silva Correia Mendes Martins Gomes Fernandes Goncalves
          Marques Alves Araujo Antunes Baptista Borges Brandao Cabral Calado Campos Castro Cerqueira Dias
          Esteves Figueiredo Fonseca Gaspar Guerreiro Leal Loureiro Macedo Medeiros Morais Nunes Pacheco
          Paiva Pires Quintela Ramos Reis Sampaio Seixas Simoes Soares Tavares Valente Vasconcelos Veloso
        `)
      },
      greek: {
        label: 'Greek',
        womanSurname: greekFeminine,
        feminine: nameList(`
          Despina Eleni Evangelia Ioanna Kalliope Katerina Melina Nefeli Thalia Xanthe Zoe Chrysa Dimitra
          Fotini Georgia Irini Myrto Niki Paraskevi Rhea Stavroula Vasiliki Athina Danae Effie Eirini Elpida
          Kassandra Konstantina Lydia Maria Marina Olympia Persefoni Sofia Theodora Anastasia Agapi Antigone
          Ariadne Artemis Calliope Daphne Eugenia Panagiota Penelope
        `),
        masculine: nameList(`
          Alexios Andreas Christos Dimitris Georgios Ioannis Konstantinos Leonidas Nikos Panos Spyros
          Stavros Theodoros Yannis Alekos Kostas Lefteris Manolis Petros Thanos Vangelis Achilleas Angelos
          Aristidis Evangelos Fotis Giorgos Ilias Kyriakos Lambros Markos Michalis Nektarios Odysseas Pavlos
          Periklis Sotiris Stelios Takis Vasilis Xenophon Christoforos Emmanouil Haris Iason Kleon Miltiadis
          Orestis
        `),
        surnames: nameList(`
          Andreadis Christou Demetriou Georgiou Karalis Lambrou Makris Nikolaidis Pappas Petridis Stavrou
          Vlachos Papadopoulos Papadakis Konstantinidis Alexiou Angelopoulos Antonopoulos Athanasiou
          Dimitriou Galanis Ioannou Kalogeropoulos Karagiannis Katsaros Kotsis Kyriakou Lazaridis Manolakis
          Mavros Michailidis Nikolaou Oikonomou Panagiotopoulos Papageorgiou Pavlidis Raptis Sarris Spanos
          Theodorou Triantafyllou Tsakiris Vasileiou Xenakis Zervas Anagnostou Balaskas Chatzis Daskalakis
          Economou Fotopoulos Giannakis Kanellopoulos Kokkinos Kostopoulos Liakos Mylonas Rigas Samaras
          Stathopoulos Tzanetakis Vardakis Zografos
        `)
      }
    }
  },
  middleEastern: {
    label: 'Middle Eastern',
    groups: {
      arabic: {
        label: 'Arabic',
        feminine: nameList(`
          Abir Abla Afaf Ahlam Aida Aisha Alia Amal Amani Amina Amira Arwa Asma Aya Aziza Badia Bahija Basima
          Basma Batoul Bushra Dalal Dalia Dana Dareen Dima Dina Fadia Fadwa Farah Farida Faten Fatima Fawzia
          Ghada Ghalia Ghina Habiba Hadil Hafsa Haifa Hala Halima Hanadi Hanan Hania Hiba Hind Huda Ibtisam
          Ikram Ilham Iman Inas Intisar Jamila Jinan Jumana Karima Khadija Khulud Kinda Lama Lamia Latifa
          Layla Lina Lubna Maha Majida Malika Manal Mariam Marwa Maysa Maysoon Mona Munira Nabila Nada Nadia
          Nahla Naila Naima Najat Najla Najwa Nawal Nisrin Noor Noura Nuha Rabab Rana Randa Rania Rasha Rawan
          Reem Rihab Rima Ruba Rula Sabah Safia Sahar Salma Salwa Samah Samar Samia Samira Sana Sawsan Shadia
          Siham Suad Suha Suhair Sumaya Taghrid Wafa Widad Yasmin Yusra Zahra Zainab Zakia Zeina
        `),
        masculine: nameList(`
          Abbas Abdulaziz Abdulkarim Abdullah Abdulrahman Adel Adnan Ahmad Akram Ali Amin Amir Ammar Amr Anas
          Anwar Ashraf Atef Ayman Ayoub Aziz Badr Bakr Bashir Basil Basim Bassam Bilal Burhan Daoud Fadel Fadi
          Fahd Faisal Faris Farouk Fathi Fawaz Fouad Ghassan Ghazi Habib Hadi Haitham Hakim Hamad Hamdi Hamid
          Hamza Hani Haroun Hasan Hashim Hatem Haydar Hisham Husam Hussein Ibrahim Idris Imad Isam Ismail Issa
          Iyad Jaber Jafar Jalal Jamal Jamil Jawad Kamal Karim Kassem Khaldoun Khaled Khalil Labib Laith Luay
          Maher Mahmoud Majed Malik Mansour Marwan Masoud Mazen Mohammed Mukhtar Munir Murad Musa Mustafa
          Nabil Nader Nadim Naim Naji Najib Nasser Nazih Nidal Nizar Omar Othman Qais Qasim Rabih Raed Rafiq
          Rami Ramzi Rashad Rashid Riad Rida Saad Sabri Saeed Salah Saleh Salem Salim Sami Samir Shadi Shafiq
          Shakir Sharif Subhi Suhail Suleiman Taha Tahir Talal Talib Tamer Tarek Tawfiq Taysir Wael Wajdi
          Walid Wasim Yahya Yasin Yasser Yazid Younes Yousef Zaid Zakaria Zaki Ziad Zuhair
        `),
        surnames: nameList(`
          Ababneh Abbas Abboud Abdallah Abdelaziz Abdelrahman Abu-Ghazaleh Abu-Khalil Abu-Zayd Afifi Ajami
          Akhras Al-Ahmad Al-Alawi Al-Ali Al-Amin Al-Ansari Al-Atrash Al-Attar Al-Badawi Al-Bakri Al-Banna
          Al-Basri Al-Bayati Al-Baz Al-Bitar Al-Dosari Al-Dulaimi Al-Faqih Al-Faraj Al-Ghamdi Al-Ghazali
          Al-Haddad Al-Hadi Al-Hadrami Al-Halabi Al-Harbi Al-Harthi Al-Hashimi Al-Himsi Al-Husseini Al-Imam
          Al-Kaabi Al-Kathiri Al-Kattan Al-Kayyali Al-Khafaji Al-Khalidi Al-Khalili Al-Khatib Al-Khayyat
          Al-Kilani Al-Kindi Al-Kuwari Al-Maghribi Al-Mahdi Al-Makki Al-Mansouri Al-Masri Al-Mufti Al-Mutairi
          Al-Najdi Al-Najjar Al-Nashashibi Al-Omari Al-Otaibi Al-Qadi Al-Qahtani Al-Qattan Al-Qurashi
          Al-Rashid Al-Rashidi Al-Rawi Al-Said Al-Saleh Al-Saqqaf Al-Sayyid Al-Shahri Al-Shami Al-Shammari
          Al-Shamsi Al-Sharqawi Al-Sheikh Al-Tamimi Al-Tawil Al-Yamani Al-Zahrani Asfour Ashour Ashqar Atallah
          Atiyeh Attia Awad Awwad Ayoub Azzam Badr Badran Barakat Dabbagh Dabbas Dahdouh Daoud Darwaza Darwish
          Deeb Diab Fahmy Farhat Ghanem Haidar Hajjar Hamadeh Hamdan Hammad Hammoud Hamouda Harb Helmi Hijazi
          Hourani Issa Jaber Jabr Jaradat Jarrah Judeh Kahwaji Khalaf Khalifa Khalil Khattab Mahfouz Malkawi
          Mansour Marouf Marzouq Mousa Musallam Mustafa Nasr Nassar Natour Nazzal Nofal Obeid Obeidat Odeh
          Omran Othman Qandil Rajab Ramadan Rashwan Rifai Saad Sabbagh Salama Salameh Samara Saqr Sayegh
          Shaaban Shaheen Shalabi Sharaf Shehadeh Shihab Suleiman Taha Tawfiq Yassin Younis Yousef Zaghloul
          Zaidan Zaitoun Zein Ziadeh Zidan Zoghbi
        `)
      },
      persian: {
        label: 'Persian',
        feminine: nameList(`
          Afsaneh Anahita Asal Atousa Azadeh Azar Azin Bahar Bahareh Banafsheh Behnaz Bita Elaheh Elham Elnaz
          Farahnaz Fariba Farideh Farnaz Farzaneh Fatemeh Fereshteh Firoozeh Forough Gelareh Giti Golnaz
          Haideh Hamideh Homa Homeira Jaleh Katayoun Khadijeh Kimiya Ladan Laleh Leila Mahin Mahnaz Mahsa
          Mahtab Mahvash Mandana Manijeh Mansoureh Marjan Maryam Marzieh Masoumeh Mehrnaz Mehrnoush Mina Minoo
          Mitra Mojgan Nahid Narges Nasrin Nastaran Nazanin Neda Negar Negin Niloufar Niosha Parastoo Pardis
          Pari Parisa Parvaneh Parvin Pegah Razieh Reyhaneh Roshanak Roxana Roya Sadaf Saeedeh Sahar Sakineh
          Samaneh Samin Sanaz Sara Sareh Sepideh Setareh Shabnam Shadi Shaghayegh Shahla Shahnaz Shahrzad
          Sharareh Shideh Shima Shirin Shiva Shohreh Shokouh Sholeh Simin Soheila Soraya Soudabeh Sousan
          Tahereh Tahmineh Taraneh Vida Yasaman Yeganeh Zahra Zeinab Zohreh
        `),
        masculine: nameList(`
          Abbas Abolfazl Afshin Ahmad Akbar Ali Alireza Amir Arash Ardeshir Arman Arya Asghar Babak Bahman
          Bahram Behnam Behrad Behrouz Behzad Bijan Dariush Davood Ebrahim Ehsan Esfandiar Esmail Faramarz
          Farhad Farrokh Farshad Farshid Farzad Farzin Fereydoun Firouz Ghasem Ghobad Gholamreza Goudarz Hamed
          Hamid Homayoun Hooman Hossein Houshang Iraj Jafar Jahangir Jamshid Javad Kambiz Kamran Karim Kaveh
          Kazem Keyvan Khashayar Khosrow Kourosh Mahmoud Majid Manouchehr Mansour Masoud Maziar Mehdi Mehran
          Mehrdad Milad Mohammad Mohsen Mojtaba Morteza Mostafa Nader Naser Navid Nima Omid Parsa Parviz Payam
          Pejman Peyman Pouria Pouya Pouyan Ramin Reza Rostam Rouzbeh Saeed Sajjad Saman Sasan Sepehr Shahin
          Shahram Shahriar Shahrokh Shapour Shervin Siamak Siavash Sina Soheil Sohrab Soroush Taghi Vahid
          Yousef
        `),
        surnames: nameList(`
          Abbasi Abedini Afshar Afzali Ahmadi Ahmadpour Akbari Akhavan Alavi Alipour Alizadeh Amini Aminzadeh
          Amiri Ansari Asadi Asgari Ashtiani Azimi Azizi Babaei Bagheri Bahrami Bakhtiari Barzegar Bayat
          Behzadi Dadgar Daneshvar Darvish Davoudi Dehghan Ebadi Ebrahimi Ehsani Emami Esfahani Eskandari
          Esmaeili Etemadi Fallah Farahani Farahmand Farhadi Fathi Fazeli Forouzandeh Ghaderi Ghaffari Ghasemi
          Gholami Ghorbani Golestani Goudarzi Habibi Haghighi Hakimi Hamidi Hashemi Hatami Hedayati Heydari
          Homayouni Hosseini Imani Izadi Jafari Jahangiri Jalali Jamshidi Javadi Kamali Karimi Karimzadeh
          Kashani Kazemi Kermani Keshavarz Khalili Khorrami Khosravi Kiani Latifi Mahmoudi Majidi Maleki
          Mansouri Masoudi Mehrabi Mirzaei Moghaddam Mohammadi Mohseni Mokhtari Montazeri Moradi Mortazavi
          Mousavi Naderi Najafi Naseri Nazari Nikpour Norouzi Nouri Omidi Panahi Parsa Pezeshki Rahimi Rahmani
          Rajabi Ranjbar Rashidi Rastegar Razavi Rezaei Rostami Sabouri Sadeghi Saeedi Safavi Salehi Salimi
          Samadi Shahidi Shariati Sharifi Shirazi Soltani Tabatabaei Tabrizi Taheri Tavakoli Tehrani Vahidi
          Yazdani Yousefi Zamani Zandi Zanjani Zare
        `)
      },
      turkish: {
        label: 'Turkish',
        feminine: nameList(`
          Adalet Adile Alev Aleyna Aliye Arzu Asli Asuman Asya Aybuke Ayfer Aygul Ayla Aylin Aynur Ayse
          Aysegul Aysel Aysen Aysun Ayten Bahar Banu Basak Begum Belgin Berna Berrin Betul Beyza Birgul Burcu
          Busra Canan Cansu Cemile Cemre Ceren Ceyda Cigdem Damla Defne Demet Didem Dilara Dilek Ebru Ece Eda
          Elif Emel Emine Esin Esma Esra Ezgi Fatma Feride Feyza Figen Filiz Fulya Funda Fusun Gamze Gizem
          Gonca Gonul Gozde Gul Gulay Gulcan Gulden Gulsen Gulsum Guzin Hacer Hale Hande Hatice Hulya Ilknur
          Ipek Irem Jale Kubra Lale Leyla Melek Melike Melis Meltem Meral Merve Meryem Mine Muge Mujde Nalan
          Nazan Nazli Nermin Nese Neslihan Nesrin Nihal Nilgun Nilufer Nuran Nuray Nurcan Nurgul Ozge Ozlem
          Pelin Perihan Pinar Reyhan Ruya Saadet Safiye Seda Selin Selma Sema Semra Serap Serpil Sevda Sevgi
          Sevil Sevim Sevval Sibel Simge Sinem Songul Suheyla Sukran Sule Suna Tuba Tugba Tugce Tulay Tulin
          Umran Yasemin Yeliz Yesim Yildiz Zehra Zerrin Zeynep Zuhal
        `),
        masculine: nameList(`
          Adem Adil Adnan Ahmet Akin Ali Alp Alparslan Alper Altan Anil Arda Arif Asim Atakan Atilla Aydin
          Ayhan Aykut Aziz Baha Bahadir Baris Batuhan Bayram Bekir Berk Berkay Bilal Bora Bulent Burak Burhan
          Cagatay Cahit Can Celal Cem Cemal Cemil Cengiz Cenk Cihan Cuneyt Davut Dogan Dogukan Ekrem Emin Emir
          Emrah Emre Enes Engin Ercan Erdal Erdem Eren Erhan Erkan Erol Ersin Ertugrul Fahri Faruk Fatih
          Ferhat Fikret Firat Furkan Gokhan Gurkan Hakan Halil Haluk Hamza Hasan Haydar Huseyin Ibrahim Ilhan
          Ilker Ilyas Ismail Kaan Kadir Kemal Kenan Kerem Koray Kubilay Levent Mahmut Mehmet Melih Mert Mesut
          Metin Murat Musa Mustafa Necati Nihat Nuri Oguz Oguzhan Okan Onur Orhan Osman Ozan Ozgur Ramazan
          Rasim Recep Refik Riza Sabri Sahin Salih Selcuk Selim Serdar Serhat Serkan Sinan Suleyman Tamer
          Taner Tarik Tayfun Tolga Tuncay Turgut Turhan Ufuk Ugur Umit Umut Utku Vedat Veli Volkan Yakup Yasar
          Yasin Yavuz Yigit Yilmaz Yunus Yusuf Zafer Zeki Ziya
        `),
        surnames: nameList(`
          Acar Akalin Akan Akar Akay Akbulut Akca Akdag Akdemir Akdeniz Akgul Akgun Akkaya Akkoyun Akman
          Akpinar Aksoy Aksu Aktas Akyildiz Akyuz Alkan Altan Altun Altuntas Aras Arikan Arslan Atasoy Atay
          Ates Avci Ayaz Aydemir Aydin Aydogdu Ayhan Bahadir Balaban Balci Baltaci Baran Basaran Bayraktar
          Bektas Berberoglu Bilgin Bolat Boyaci Bozkurt Budak Bulut Cakir Celik Cetin Cevik Demir Demirbas
          Demirci Dogan Durak Durmaz Durmus Ekici Ekmekci Eraslan Erbay Eroglu Ersoy Ertas Erturk Guler Gunes
          Isik Kahveci Kaplan Kara Karabulut Karadeniz Karaduman Kartal Kaya Keskin Kilic Koc Koca Kocak
          Korkmaz Kose Koyuncu Kucuk Kurt Kutlay Kuzucu Nalbantoglu Okumus Okur Orbay Ozbey Ozcan Ozdemir
          Ozdogan Ozer Ozkan Ozkara Ozturk Polat Sahin Sakarya Sari Sarioglu Sen Sener Sezer Sezgin Simsek
          Sinanoglu Solmaz Soylu Tas Tasci Tekin Terzi Tokgoz Topaloglu Toraman Turan Tutuncu Tuzun Ulusoy
          Unal Uzun Yalcin Yaman Yavuz Yazici Yesilkaya Yildirim Yildiz Yildizoglu Yilmaz Yorulmaz Yuksel
          Zengin Zorlu
        `)
      }
    }
  },
  hebrew: {
    label: 'Hebrew',
    groups: {
      hebrew: {
        label: 'Hebrew',
        feminine: nameList(`
          Adi Adina Adva Agam Ahava Ahuva Aliza Alona Amiela Anat Arella Ariela Atara Avia Avigail Avishag
          Avital Aviva Ayala Ayelet Batsheva Batya Bilha Bina Bosmat Bracha Carmela Carmit Chana Chava Chaya
          Chedva Dafna Dalia Dalit Dana Daniela Devora Dganit Dikla Dina Ditsa Dorit Drora Dvira Edna Efrat
          Einat Einav Eliana Elisheva Ella Emuna Erela Ester Galia Galit Ganit Geula Gila Hadas Hadassa Hagar
          Hagit Hallel Hamutal Hanita Hila Idit Ifat Ilana Ilanit Inbal Inbar Irit Kalanit Karmiya Karnit
          Keren Kinneret Leah Levana Levina Liat Libi Liel Lihi Lilach Limor Linoy Liora Liraz Lital Livnat
          Maayan Malka Margalit Matana Maya Maytal Mazal Meira Meirav Menucha Merav Michal Milka Mira Miri
          Miriam Moran Moriah Naama Naomi Nava Navit Nechama Neta Nili Nira Nitza Niva Noa Noga Noya Nurit
          Odelia Ofra Ofri Ora Orit Orli Orna Ortal Oshra Oshrit Osnat Pazia Pazit Pnina Rachel Ranit Ravit
          Reuma Reut Revital Rina Rivka Romi Rona Ronit Rotem Ruchama Ruth Ruti Sagit Sara Sarit Shalva Shani
          Sharona Shifra Shira Shiran Shlomit Shoshana Shulamit Sigal Sigalit Sima Sivan Smadar Tali Talia
          Talma Tamar Tami Techiya Tehila Temima Tiferet Tikva Tirtsa Tova Tziona Tzipora Tzivia Varda Vardit
          Vered Yaara Yaarit Yael Yaffa Yafit Yahavit Yamit Yardena Yehudit Yocheved Yonit Yosefa Zahava
          Zehava Zehorit Zila Ziva
        `),
        masculine: nameList(`
          Achikam Adam Adar Adir Adoram Aharon Akiva Alon Amiel Amihai Amir Amiram Amit Amitai Amnon Amos
          Ariel Arik Arnon Asa Asael Asaf Asher Avi Aviad Avichai Avigdor Avinoam Aviram Avishai Aviv Avner
          Avraham Avshalom Ayal Azriel Barak Baruch Benzion Betzalel Binyamin Boaz Carmel Chaggai Chaim Chanan
          Dan Dani Daniel David Dekel Dor Dori Doron Dov Dror Dvir Efraim Ehud Eitan Elad Elazar Elchanan
          Eldad Eli Eliezer Elimelech Elior Eliran Elisha Eliyahu Elnatan Elon Emanuel Eran Erel Erez Evyatar
          Eyal Ezra Gad Gadi Gal Gamliel Gavriel Gedalia Gershon Geva Gideon Gil Gilad Gili Giora Golan Gur
          Guy Hanoch Harel Hillel Idan Ido Ilan Itai Itamar Itiel Itzik Kfir Kobi Levi Lior Liran Liron Manor
          Maor Maoz Matan Matityahu Meir Menachem Menashe Micha Michael Mordechai Moshe Moti Naaman Nachman
          Nachshon Nachum Nadav Nadiv Naftali Naor Natan Nati Nechemia Neri Netanel Nimrod Nir Nissan Nissim
          Nitzan Niv Noach Noam Oded Ofer Ofir Ohad Omer Omri Oren Ori Oron Oshri Ovadia Oved Oz Peretz
          Pinchas Raanan Rachamim Rafael Rafi Rami Ran Ravid Raviv Raz Reshef Reuven Roee Ron Ronen Roni Sagi
          Sason Shabtai Shachar Shai Shalev Shalom Shamai Shaul Shavit Shimon Shimshon Shlomi Shlomo Shmuel
          Stav Tal Talmon Tamir Tomer Tuvia Tzemach Tzvi Tzvika Udi Uri Uriel Uzi Yaakov Yadin Yahel Yair
          Yakir Yaniv Yaron Yechezkel Yechiel Yehonatan Yehoshua Yehuda Yerucham Yeshayahu Yiftach Yigal Yinon
          Yishai Yisrael Yitzhak Yoad Yoav Yochai Yochanan Yoel Yogev Yonadav Yonatan Yoram Yosef Yossi Yuval
          Zamir Zeev Zion Ziv Zohar Zvulun
        `),
        surnames: nameList(`
          Adar Adir Agam Agmon Aharon Aharoni Almagor Almog Alon Aloni Alroy Amiel Amit Amitai Amram Arad
          Arbel Argaman Ariel Arieli Armon Armoni Arnon Asaf Asher Ashkenazi Avidan Avigdor Aviner Avinoam
          Avishai Avital Aviv Avivi Avner Avneri Avni Avraham Avrahami Ayalon Bachar Bar Bar-Gil Bar-Ilan
          Bar-Lev Bar-Shaul Bar-Yosef Bar-Zohar Barak Baram Barkai Baruch Barzel Barzilai Ben-Aharon Ben-Ami
          Ben-Ari Ben-Artzi Ben-Avraham Ben-David Ben-Dor Ben-Ezra Ben-Haim Ben-Israel Ben-Meir Ben-Menachem
          Ben-Moshe Ben-Natan Ben-Nun Ben-Or Ben-Porat Ben-Shalom Ben-Shaul Ben-Shushan Ben-Tal Ben-Tov
          Ben-Yaakov Ben-Yair Ben-Yehuda Ben-Yishai Ben-Yosef Ben-Zion Ben-Zvi Betzalel Binyamin Biran Bracha
          Canaani Carmel Carmeli Carmi Caspi Chen Cohen Dagan Daniel David Davidi Dayan Dekel Dor Doron Dror
          Drori Duvdevani Dvir Dvori Efrati Eilat Eitan Elazar Eliezer Elimelech Eliyahu Eran Erez Eshel
          Eshkol Even Ezer Ezra Faran Gabbai Gad Gal Galil Galili Gamliel Gavriel Gefen Gershon Gershuni Geva
          Gil Gilad Giladi Gilboa Ginosar Golan Goren Gur Hacohen Hadar Hadas Haim Halevi Hanegbi Har-Even
          Harari Harel Harpaz Hazan Hermon Hermoni Hillel Hod Idan Ilan Inbar Itamar Ivri Kadosh Kafri
          Kahalani Kariv Katz Katzir Kedar Kedem Kedmi Keinan Keren Keshet Kfir Kidron Kimchi Kishon Kochav
          Kochavi Koren Lahav Lamdan Lapid Lavan Lavi Lev Levana Levavi Levi Liron Livni Lotan Maayan Magen
          Malachi Malka Manor Maor Maoz Matan Matzliach Meir Meiron Melamed Menahem Menashe Meshulam Mizrahi
          Mor Morag Moran Mordechai Moshe Naftali Nagar Nahir Nahmani Nahum Naor Natan Navon Neeman Neria
          Nesher Nir Nissan Nitzani Noach Noam Noy Ofek Ofer Ofir Omer Or Oren Orpaz Ovadia Oved Oz Ozeri Paz
          Peer Peled Peleg Peles Peretz Pinhas Porat Rafael Rafaeli Rahamim Ratzon Ravid Raviv Raz Regev
          Reshef Reuven Rokach Ron Ronen Rotem Saar Sadeh Sagi Sapir Sasson Segal Segev Sela Shabtai Shachaf
          Shahar Shai Shaked Shalev Shalit Shalom Shamgar Shamir Shani Sharon Sharoni Shaul Shavit Shefer
          Shemesh Shemtov Shimon Shimoni Shir Shiran Shlomo Shmuel Shmueli Shoham Shomron Shoshan Shushan
          Simantov Sinai Sivan Sneh Sofer Stavi Tal Tamir Tomer Topaz Tzadok Tzarfati Tzemach Tzur Tzuriel
          Tzvi Uziel Vardi Vered Vilnai Yaakov Yaakovi Yaari Yadin Yahalom Yahav Yakir Yanai Yaniv Yarden
          Yardeni Yarkoni Yarom Yaron Yechiel Yefet Yehezkel Yekutieli Yerushalmi Yishai Yisrael Yisraeli
          Yitzhak Yitzhaki Yogev Yona Yosef Yovel Zahavi Zaken Zamir Zeevi Zemer Zion Ziv Zohar
        `)
      }
    }
  },
  eastAsian: {
    label: 'East Asian',
    groups: {
      chinese: {
        label: 'Chinese',
        feminine: nameList(`
          Meiling Xiaoyu Xiulan Yuxin Ruoxi Jiayi Shuyi Yutong Zihan Aiyun Baoyu Chunhua Fanghua Guiying
          Haiyan Hongmei Huifang Jiahui Jingyi Lihua Liying Meihua Mingzhu Qiuyue Ruolan Shuhua Shuying
          Wanting Wenjing Xiaohong Xiaoli Xiaomei Xiaoyan Xinyi Xueying Yanling Yaqi Yifei Yingying Yuhan
          Yujie Yulan Yuqi Yuyan Zhiling Shiyu Siyu Mengyao Jingwen Lanfang Qingyi Chenxi Anqi Yiran Xinyu
          Huiyu Lijuan Shufen Suying Wenxin Xiaojing Yanhong Yuemei Zhenzhen Lan Mei Jing Ying Ling
        `),
        masculine: nameList(`
          Bowen Dawei Haoran Haoyu Hongwei Jianguo Jiahao Jianhua Jinlong Junjie Kaiwen Lixin Mingyu Minghao
          Qiming Ruihan Shaowei Shengli Tianyi Weiming Wenbo Xiaobo Xiaolong Yichen Yifan Yongjun Yuchen
          Yuhang Yunfei Zhenyu Zhihao Zhiwei Zihao Zimo Haoyang Jiaming Junhao Longfei Pengfei Renjie
          Tianyou Wenhao Xiaodong Xingyu Yanbo Yifeng Yuxuan Zhanpeng Zhiyuan Guowei Huaqiang Jiancheng
          Lianjie Mingjie Shiyang Weidong Wenjun Xuefeng Yunlong Deming Fengyi Guoliang Chao Feng Gang Jian
          Jun Kai Lei Long Qiang Tao Wei Yong
        `),
        surnames: nameList(`
          Wang Li Zhang Liu Chen Yang Huang Zhao Wu Zhou Xu Sun Ma Zhu Hu Guo He Gao Lin Luo Zheng Liang Xie
          Song Tang Han Feng Deng Cao Peng Zeng Xiao Tian Dong Yuan Pan Cai Jiang Yu Du Ye Cheng Wei Su Lu
          Ding Ren Shen Yao Cui Zhong Tan Fan Jin Shi Liao Jia Xia Fu Fang Bai Zou Meng Xiong Qin Qiu Hou
          Xue Yan Duan Lei Long Shao Wan Qian Tao Mo Kong Hao Gu Mao Yin Chang Kang Dai Yi Ni Qi Zhuang Lan
          Lai Ou Bao Shang Mei Wen Tong Ge Xing An Chu Hua Rao Pang Yue Mu Bian Jiao Cen Lou Gong Ruan Yun
          Che Shu Ji Ling Chai Huo Pei Ai Qu Sheng Zuo Leng Gan Nie Zhan
        `)
      },
      japanese: {
        label: 'Japanese',
        feminine: nameList(`
          Aiko Akane Akemi Akiko Ami Asuka Ayaka Ayako Ayame Chiaki Chie Chihiro Chiyo Emi Eri Fumiko Hana
          Hanae Haruka Haruko Hikari Hina Hiromi Hitomi Honoka Kaede Kana Kaori Kasumi Kazuko Keiko Kiyoko
          Kokoro Kumiko Mai Maki Mami Mana Mao Mariko Masako Mayu Megumi Michiko Midori Mika Miki Minako
          Misaki Mitsuko Miyuki Momoko Nanami Naoko Natsuki Noriko Rei Reiko Rin Sachiko Sakura Sayaka
          Setsuko Shiori Suzu Takako Tomoko Tsubaki Yoko Yui Yuki Yukiko Yumi Yuna Yuriko Haruna Kanon Mio
          Riko Saki Wakana Yoshiko
        `),
        masculine: nameList(`
          Akio Akira Atsushi Daichi Daisuke Eiji Fumio Goro Hajime Haruki Haruto Hayato Hideaki Hideo Hiroki
          Hiroshi Hiroto Hisashi Ichiro Isamu Jiro Jun Kaito Katsuo Kazuki Kazuo Kei Keisuke Kenji Kenta
          Koji Kosuke Kota Makoto Masaru Masato Minoru Naoki Noboru Osamu Renji Ren Riku Ryo Ryota Ryuji
          Satoshi Shigeru Shin Shinji Shota Susumu Tadashi Takashi Takeshi Takumi Taro Tatsuya Tetsuya
          Tomoya Toru Yasuo Yoshiro Yusuke Yuto Yuji Kenshin Sota Tsubasa Yamato Shun
        `),
        surnames: nameList(`
          Sato Suzuki Takahashi Tanaka Watanabe Ito Yamamoto Nakamura Kobayashi Kato Yoshida Yamada Sasaki
          Yamaguchi Matsumoto Inoue Kimura Hayashi Shimizu Yamazaki Mori Abe Ikeda Hashimoto Yamashita
          Ishikawa Nakajima Maeda Fujita Ogawa Goto Okada Hasegawa Murakami Kondo Ishii Saito Sakamoto Endo
          Aoki Fujii Nishimura Fukuda Ota Miura Fujiwara Okamoto Matsuda Nakagawa Nakano Harada Ono Tamura
          Takeuchi Kaneko Wada Nakayama Ishida Ueda Morita Hara Shibata Sakai Kudo Yokoyama Miyazaki
          Miyamoto Uchida Takagi Ando Taniguchi Maruyama Imai Takada Fujimoto Takeda Murata Ueno Sugiyama
          Masuda Sugawara Hirano Otsuka Chiba Kubo Matsui Iwasaki Sakurai Kinoshita Noguchi Matsuo Nomura
          Kikuchi Sano Onishi Sugimoto Arai Hamada Ichikawa Furukawa Mizuno Komatsu Shimada Kojima Takano
          Yamauchi Nishida Akiyama Hoshino Kawaguchi Kitamura Nagai Tsuchiya Amano Hirata Kawamura Okabe
          Shinohara
        `)
      },
      korean: {
        label: 'Korean',
        feminine: nameList(`
          Ara Bora Chaewon Dahye Dasom Eunji Eunbi Gaeun Haeun Haneul Hayoung Hyejin Hyeri Hyunjoo Jieun
          Jihye Jisoo Jiwoo Jiyeon Jiyoung Juhee Minji Minseo Minyoung Nari Sena Seoyeon Seoyun Soojin Sohee
          Somin Subin Sujin Sunhee Sunmi Yeji Yejin Yerin Yoojin Yoona Yunhee Areum Boram Chaeyoung Dain
          Eunseo Gayoung Hyesoo Hyunji Inha Jaehee Jiah Joohyun Kyungmi Mijin Miyoung Nayeon Saerom Seulgi
          Sooah Sooyoung Yeonhee Youngmi Hyesun Mirae
        `),
        masculine: nameList(`
          Byungho Chanwoo Daehyun Dongha Donghyun Dongwook Doyun Gunwoo Hojun Hyunwoo Hyunsoo Insoo Jaeho
          Jaehyun Jaewon Jihoon Jinho Jinwoo Joonho Junseo Junyoung Kangmin Kyungho Minho Minjun Minsoo
          Minwoo Sangwoo Sanghoon Seojun Seungho Seunghyun Seungmin Siwoo Sungho Sungjin Sungmin Taehyun
          Taeyang Wonjae Woojin Yeonwoo Yongsu Youngho Yunho Chulsoo Daeho Dongjun Hyukjin Jaesung Jiho
          Jongmin Joowon Kihoon Myungsoo Sangmin Seokjin Sunghoon Taewoo Wonbin Yoonseok Hangyeol Jaemin
          Juwon Minhyuk Sejun
        `),
        surnames: nameList(`
          Kim Lee Park Choi Jung Kang Cho Yoon Jang Lim Han Oh Seo Shin Kwon Hwang Ahn Song Jeon Hong Yoo Ko
          Moon Yang Son Bae Baek Heo Nam Shim Noh Ha Kwak Sung Cha Joo Woo Koo Min Ryu Na Jin Ji Uhm Chae
          Won Chun Bang Gong Hyun Ham Byun Yeom Yeo Choo Do Seok Seol Gil Yeon Wi Pyo Myung Ki Ban Ra Geum
          Ok Yook Maeng Tak Eun Bong Namgung Hwangbo Jegal Seonu
        `)
      }
    }
  },
  invented: { label: 'Invented (fantasy and science fiction)' }
};
