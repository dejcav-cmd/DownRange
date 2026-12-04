// Content for "The Right Behind Every Right". Strings use double quotes on purpose (apostrophes inside).

export const SLUG = "the-right-behind-every-right"
export const URL = "https://www.downrangeco.com/second-amendment/" + SLUG
export const TITLE = "The Right Behind Every Right"
export const DEK = "Twenty-seven words, written by men who had just beaten the strongest army on earth. What they meant, why they wrote them, and why the rest of the Bill of Rights leans on them."
export const PUBLISHED = "2026-12-04"

export const CLAUSES = [
  {
    id: "militia",
    text: "A well regulated Militia,",
    label: "The militia",
    body: [
      "In 1791, \"well regulated\" meant well functioning: trained, disciplined, in good working order. It did not mean buried in rules.",
      "And the militia was not an arm of the state. George Mason told Virginia's ratifying convention it was \"the whole people,\" with only a few public officers excepted. The founders feared a permanent army answerable to the government. Their answer was ordinary citizens who knew how to shoot.",
    ],
  },
  {
    id: "purpose",
    text: "being necessary to the security of a free State,",
    label: "The reason",
    body: [
      "This clause states a purpose. It does not set a limit. In Heller, the Supreme Court read it the way lawyers read any preamble: it explains why the right matters, and the operative clause that follows says what the right is.",
      "Note the word \"free.\" The founders had lived under a government that sent soldiers to seize colonial powder. Security of a free state was the point.",
    ],
  },
  {
    id: "people",
    text: "the right of the people",
    label: "The people",
    body: [
      "The same three words appear in the First Amendment (assembly and petition) and the Fourth (searches and seizures). Nobody reads those as rights that belong to a government body. The Heller Court made the same point: \"the people\" are individuals.",
      "That is the textual heart of the case for an individual right.",
    ],
  },
  {
    id: "arms",
    text: "to keep and bear Arms,",
    label: "Keep and bear",
    body: [
      "To keep is to have: arms in your home, ready for use. To bear is to carry. Heller confirmed the first, and in 2022 Bruen confirmed that the right reaches beyond the front door.",
      "The founders also wrote \"Arms,\" not \"muskets.\" The Court has said the protection is not frozen to 1791 technology, though it is not a right to every weapon in every circumstance.",
    ],
  },
  {
    id: "infringed",
    text: "shall not be infringed.",
    label: "Not infringed",
    body: [
      "The verb is revealing. You do not infringe something that is not already there. The amendment does not hand out a right. It treats the right as older than the Constitution and forbids Congress from cutting into it.",
      "That older source is where the story starts.",
    ],
  },
]

export const CLAUSE_WORDS = CLAUSES.map(c => c.text.split(" ").length)

export const TIMELINE = [
  { year: "1689", tag: "England", title: "The English Bill of Rights", body: "After the Glorious Revolution, Parliament declares that Protestant subjects may have arms for their defence suitable to their conditions and as allowed by law. The founding generation grew up on this text, and Blackstone later called the right an auxiliary one that protected personal security." },
  { year: "1775", tag: "Massachusetts", title: "Lexington and Concord", body: "British regulars sent from Boston to seize militia stores at Concord meet armed colonists at Lexington and Concord on April 19. The shooting war of the Revolution begins over arms and powder." },
  { year: "1776", tag: "Virginia", title: "Mason writes the Virginia Declaration", body: "George Mason is the principal author of the Virginia Declaration of Rights, adopted in June. It names a well regulated militia, composed of the body of the people and trained to arms, as the proper and natural defence of a free state." },
  { year: "1788", tag: "Ratification", title: "Federalist 46 and the Virginia debates", body: "Madison argues that Americans enjoy \"the advantage of being armed,\" which he says Europe's rulers dared not allow their subjects. In Richmond, Mason and Patrick Henry warn that Congress could neglect to arm the militia and let it wither." },
  { year: "1789", tag: "Congress", title: "Madison proposes the amendments", body: "Having opposed a bill of rights, Madison promised Virginia he would pursue one. On June 8, 1789 he introduces amendments in the House. A House committee moves the militia clause to the front, and the Senate trims the wording further." },
  { year: "1791", tag: "Ratified", title: "The Second Amendment becomes law", body: "On December 15, 1791 the states ratify the Bill of Rights. The right to keep and bear arms takes second place, right behind the First Amendment's guarantees of religion, speech, press, assembly and petition." },
  { year: "1868", tag: "Reconstruction", title: "The Fourteenth Amendment", body: "After the Civil War, the Fourteenth Amendment writes equal protection and due process into the Constitution. Disarmament of freedmen under the postwar Black Codes was one of the abuses it answered, and it is the route the Court later used to apply the Second Amendment to the states." },
  { year: "2008", tag: "Supreme Court", title: "District of Columbia v. Heller", body: "By a 5 to 4 vote the Court holds that the Second Amendment protects an individual right to possess a firearm unconnected with militia service, including for self-defense in the home. The majority also says the right is not unlimited." },
  { year: "2010", tag: "Supreme Court", title: "McDonald v. Chicago", body: "The Court holds that the right binds state and local governments through the Fourteenth Amendment, not only the federal government." },
  { year: "2022", tag: "Supreme Court", title: "New York State Rifle & Pistol Assn. v. Bruen", body: "The Court holds that the right extends to carrying in public, and that a modern gun law has to fit the nation's historical tradition of firearm regulation." },
  { year: "2024", tag: "Supreme Court", title: "United States v. Rahimi", body: "In an 8 to 1 decision, the Court upholds a federal ban on gun possession by a person under a domestic-violence restraining order, applying the history-based test and reading it as a search for principles, not exact twins." },
  { year: "2026", tag: "Now", title: "The AR-15 ban cases", body: "On December 2, 2026 the justices hear arguments in Khaya v. Cook County and Grant v. Higgins, challenges to AR-15 bans in Illinois and Connecticut. A ruling is expected by the end of the Court's term in mid-2027." },
]

export const WEB = [
  { id: "a1", short: "1st", name: "First Amendment", claim: "Speech, press, assembly and petition", body: "The founders had just watched petitions to the Crown go unanswered. A people able to petition, and able to defend themselves if petitions fail, hold a very different position from a people who can only ask. Heller notes that \"the right of the people\" is the same phrase used for assembly and petition.", angle: -90 },
  { id: "a3", short: "3rd", name: "Third Amendment", claim: "No quartering of soldiers in homes", body: "The Third Amendment and the Second are two answers to the same fear: a standing army pressing on civilian life. One keeps soldiers out of the house. The other keeps ordinary citizens capable of resisting if it ever came to that.", angle: -30 },
  { id: "a4", short: "4th", name: "Fourth Amendment", claim: "Security of person, house, papers", body: "The Fourth protects \"the right of the people to be secure in their persons, houses, papers, and effects.\" The Second protects the practical means of staying secure when no officer is nearby. Both use the language of the individual.", angle: 30 },
  { id: "a5", short: "5th", name: "Fifth Amendment", claim: "Due process and property", body: "Grand juries, trials and due process are how a free people settle disputes without force. The founders' view was that these institutions last because the people who rely on them are not helpless if they fail.", angle: 90 },
  { id: "a10", short: "10th", name: "Tenth Amendment", claim: "Powers reserved to states and people", body: "In Federalist 46, Madison argued that state governments, \"with the people on their side,\" could check a federal army. His picture of the federal-state balance, which the Tenth Amendment later wrote down, rested on armed citizens and militia officers appointed by the states.", angle: 150 },
  { id: "a14", short: "14th", name: "Fourteenth Amendment", claim: "Equal protection for all citizens", body: "After the Civil War, Black Americans in the South faced disarmament under the Black Codes and organized violence. Reconstruction-era lawmakers wrote the Fourteenth Amendment with that history in front of them, and McDonald v. Chicago later held that it applies the Second Amendment to the states.", angle: 210 },
]

export const QUOTES = [
  { who: "James Madison", role: "Principal drafter of the Bill of Rights", img: "madison", quote: "the advantage of being armed", source: "Federalist No. 46, January 29, 1788", note: "Madison argued that the people, their state governments and their militia formed a barrier no federal army could overcome. He put the militia at nearly half a million citizens with arms, against a regular army he estimated at 25,000 to 30,000." },
  { who: "George Mason", role: "Author of the Virginia Declaration of Rights", img: "mason", quote: "the whole people", source: "Virginia Ratifying Convention, June 1788", note: "Mason answered his own question, \"who are the militia?\": all the people, apart from a few public officers. He was one of three delegates who refused to sign the Constitution, in large part because it had no bill of rights." },
  { who: "Patrick Henry", role: "Virginia orator and Anti-Federalist", img: "henry", quote: "Guard with jealous attention the public liberty", source: "Virginia Ratifying Convention, June 1788", note: "Henry led the opposition to the Constitution in Richmond. He and Mason warned that Congress, given power over the militia, might neglect to arm it. That fear helped carry the demand for amendments." },
]

export const SOURCES = [
  ["Cornell Legal Information Institute: Historical Background of the Second Amendment", "https://www.law.cornell.edu/constitution-conan/amendment-2/historical-background-of-the-second-amendment"],
  ["Founders Constitution (University of Chicago): Federalist No. 46", "https://press-pubs.uchicago.edu/founders/documents/a1_8_12s25.html"],
  ["Founders Constitution: Virginia Ratifying Convention debates, June 1788", "https://press-pubs.uchicago.edu/founders/documents/a1_8_12s27.html"],
  ["Founders Constitution: English Bill of Rights, 1689", "https://press-pubs.uchicago.edu/founders/documents/amendIIs3.html"],
  ["SCOTUSblog: District of Columbia v. Heller", "https://scotusblog.com/case-files/cases/dc-v-heller/"],
  ["National Constitution Center: District of Columbia v. Heller", "https://constitutioncenter.org/the-constitution/supreme-court-case-library/district-of-columbia-v-heller"],
  ["Cornell LII: Rahimi and applying the Bruen standard", "https://www.law.cornell.edu/constitution-conan/amendment-2/rahimi-and-applying-the-second-amendment-bruen-standard"],
  ["Ballotpedia: United States v. Rahimi", "https://ballotpedia.org/United_States_v._Rahimi"],
  ["Britannica: Second Amendment, origins and historical antecedents", "https://www.britannica.com/topic/Second-Amendment/Origins-and-historical-antecedents"],
  ["History News Network: Why Did Madison Write the Second Amendment? (the contrary view)", "https://historynewsnetwork.org/article/why-did-madison-write-the-second-amendment"],
  ["Halbrook, Georgetown Journal of Law and Public Policy (the reply to that view)", "https://www.law.georgetown.edu/public-policy-journal/wp-content/uploads/sites/23/2022/09/GT-GLPP220045.pdf"],
]

export const DOC_FACTS = [
  ["Sent to the states", "September 1789. Congress proposed twelve articles, not ten."],
  ["Where the right sat", "It was the fourth article on the list. When the states ratified only ten, it moved to second place."],
  ["Ratified", "December 15, 1791, when Virginia became the state that put the Bill of Rights over the line."],
  ["Kept by", "The National Archives, in Washington, with the Declaration and the Constitution."],
]

export const DRAFT = {
  madison: {
    label: "Madison's draft",
    date: "June 8, 1789",
    text: "The right of the people to keep and bear arms shall not be infringed; a well armed and well regulated militia being the best security of a free country; but no person religiously scrupulous of bearing arms shall be compelled to render military service in person.",
  },
  final: {
    label: "The ratified text",
    date: "December 15, 1791",
    text: "A well regulated Militia, being necessary to the security of a free State, the right of the people to keep and bear Arms, shall not be infringed.",
  },
  changes: [
    ["The militia clause moved to the front", "A House committee put the militia clause first and the right second, so the sentence now opens with its reason."],
    ["\"Well armed\" disappeared", "Madison's draft said the militia needed to be well armed and well regulated. The final text keeps only well regulated."],
    ["\"Best security\" became \"necessary to the security\"", "The Senate made that change. Along the way, \"free country\" also became \"free State.\""],
    ["The conscientious-objector clause was cut", "Madison wanted to protect people religiously opposed to bearing arms. The House kept the clause; the Senate removed it."],
    ["\"Trained to arms\" was proposed, then rejected", "Elbridge Gerry tried to add it in the House. It failed. The House committee had added \"composed of the body of the people,\" but the Senate struck it out."],
  ],
}

export const TODAY = [
  { icon: "01", title: "Freedom", text: "A subject waits for permission. A citizen is trusted. The amendment is the founders' statement that you belong to the second group, and that your safety is not something the government hands out." },
  { icon: "02", title: "Protection", text: "When something goes wrong, help is minutes away and you are already there. The right to defend yourself and the people you love is the oldest right there is, and the amendment says the law cannot declare you helpless." },
  { icon: "03", title: "Dignity", text: "It asks nothing about your size, your age or your strength. The smaller, the older, the one who is alone: this is the right that lets them stand as equals." },
  { icon: "04", title: "Legacy", text: "A right survives only in people who know it and use it well. Every shooter who trains, every parent who teaches the four rules, every neighbor who learns the law carries it forward." },
]

export const PLEDGE = [
  ["Know it", "I can say what the twenty-seven words mean and why they were written."],
  ["Practice it", "I will train and handle every firearm as if it were loaded."],
  ["Protect it", "I will stay informed, show up, and speak up for it."],
  ["Pass it on", "I will teach someone else, starting with my own family."],
]
