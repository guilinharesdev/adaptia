import type { Question } from './questions'

// Original stimuli, independent of the imported SAT mirror. The mirror often
// contains only the question stem and drops the passage or research notes.
type ReadingItem = readonly [string, string, readonly [string, string, string, string], string, 1 | 2 | 3]

const vocabulary: ReadingItem[] = [
  ['The engineer used two independent tests to _____ the first result before recommending a change.', 'Which choice completes the text with the most logical word?', ['corroborate', 'conceal', 'anticipate', 'discard'], 'The second test confirms the first result.', 2],
  ['The article treats the first estimate as _____ because a larger survey may change it.', 'Which choice completes the text?', ['provisional', 'inevitable', 'unrelated', 'exhaustive'], 'An estimate open to revision is provisional.', 2],
  ['An informal exchange grew into a _____ partnership that lasted twenty years.', 'Which choice completes the text?', ['durable', 'brief', 'random', 'doubtful'], 'The long duration supports durable.', 1],
  ['The new rule was meant to _____ noise, and readings fell as soon as it took effect.', 'Which choice completes the text?', ['mitigate', 'magnify', 'forecast', 'illustrate'], 'The readings show that the rule reduced noise.', 2],
  ['The historian argues that the two accounts are _____: each describes an aspect that the other omits.', 'Which choice completes the text?', ['complementary', 'interchangeable', 'unreliable', 'contradictory'], 'The accounts add different information rather than replacing each other.', 3],
  ['The artist hopes that fragments of old signs will _____ memories in viewers who recognize the lettering.', 'Which choice completes the text?', ['evoke', 'erase', 'measure', 'interrupt'], 'Recognizing the signs can call memories to mind.', 2],
  ['Although the directions were short, they were sufficiently _____ to leave no doubt about what to do.', 'Which choice completes the text?', ['explicit', 'hesitant', 'ambiguous', 'irrelevant'], 'The lack of doubt indicates explicit instructions.', 1],
  ['The researcher chose a _____ sample, including many ages and backgrounds.', 'Which choice completes the text?', ['diverse', 'uniform', 'minute', 'recent'], 'The sample has a variety of ages and backgrounds.', 1],
  ['The apparent conflict is _____ once the reader notices that the articles use different meanings of the term.', 'Which choice completes the text?', ['reconcilable', 'unavoidable', 'permanent', 'incidental'], 'Different definitions explain how the claims can be brought into agreement.', 3],
  ['For years the path was _____ to walkers. Signs now clearly indicate where it begins.', 'Which choice completes the text?', ['obscure', 'essential', 'visible', 'crowded'], 'The new signs contrast with how hard the path was to find.', 1],
  ['The findings may be _____ to similar settings, but the authors caution against applying them everywhere.', 'Which choice completes the text?', ['generalizable', 'incompatible', 'indecipherable', 'obsolete'], 'The sentence concerns extending findings beyond the original setting.', 3],
  ['Because each voice in the recording can be heard clearly, the archivist decided that the recording was _____.', 'Which choice completes the text?', ['intelligible', 'distorted', 'tentative', 'fragmentary'], 'Intelligible means understandable.', 1],
  ['Even incomplete records were useful: they _____ the next search by narrowing its possible dates.', 'Which choice completes the text?', ['guided', 'prevented', 'invalidated', 'disguised'], 'Narrowing the dates helped direct the next search.', 1],
  ['The map is intentionally _____. It shows only enough detail to communicate the broad pattern.', 'Which choice completes the text?', ['schematic', 'ornate', 'ambiguous', 'comprehensive'], 'A schematic representation simplifies details.', 3],
  ['The new evidence did not _____ the proposed explanation; it actually strengthened it.', 'Which choice completes the text?', ['undermine', 'support', 'summarize', 'extend'], 'The contrast calls for a word meaning to weaken.', 2],
  ['Rather than announcing a conclusion, the author _____ several plausible explanations for the pattern.', 'Which choice completes the text?', ['considers', 'verifies', 'ignores', 'prohibits'], 'Evaluating possibilities fits a discussion without a final conclusion.', 2],
  ['The forecast proved _____: it applied to coastal towns but failed farther inland.', 'Which choice completes the text?', ['limited', 'universal', 'pointless', 'independent'], 'The forecast had a restricted geographical scope.', 2],
]

const EVIDENCE_DISTRACTORS = [
  'The online notices appeared only in the museum building.',
  'The average wait was longer after the second counter opened.',
  'Plants exposed to light at night flowered first on average.',
  'Sales remained constant until the Friday date was announced.',
  'The store stopped renting tools after lowering its prices.',
  'Both roadside readings increased during the months in question.',
  'The poet asked the translator to ignore sound patterns entirely.',
  'Advanced players made up a larger share of the second group.',
  'The café sold the same number of loaves on both days.',
  'The paper reported a separate trial at every temperature.',
  'The reviewers found the revised version less vivid.',
  'More riders took the repaired route after dark.',
  'The two types of seed were grown on the same plot.',
  'The disagreement concerned only scenes with a single location.',
  'The later maps continued to show the original shallow crossing.',
  'Neither survey asked participants about illustrations.',
  'The office reduced both its hourly power use and its hours of operation.',
] as const

type Context = readonly [string, string, string, string, string]
const evidence: Context[] = [
  ['A museum advertised identical exhibitions in print and online. Print notices appeared near the museum, while online notices reached several surrounding towns.', 'What difference between the notices does the text establish?', 'The online notices reached a wider geographic area.', 'Only the print notices described both exhibitions.', 'The print notices were distributed more often.'],
  ['A repair shop recorded the same number of visits in May and June. Customers in June waited less on average, after the shop added a second service counter.', 'Which conclusion is supported by the text?', 'Average waiting time was lower in June without a drop in visits.', 'The additional counter attracted fewer customers.', 'All June visitors were served immediately.'],
  ['Plants in two rooms received identical daytime light. Those in one room also received dim light at night and flowered later on average.', 'Which statement best describes the observation?', 'Nighttime light was associated with later flowering.', 'Daytime light was stronger for plants that flowered first.', 'All of the plants flowered at the same time.'],
  ['A theatre changed only the day of one performance, moving it from Tuesday to Friday. Sales rose, but the increase had started before the day was announced.', 'Why does the earlier increase matter?', 'It weakens the claim that the changed day caused the entire increase.', 'It shows that Friday tickets were cheaper.', 'It proves that no buyers preferred Friday.'],
  ['Residents could borrow tools from a library or rent them from a store. Borrowing remained steady after the store lowered its prices.', 'Which statement is supported?', 'The store’s lower prices did not coincide with a decline in borrowing.', 'Most residents preferred renting over borrowing.', 'The library began charging higher fees.'],
  ['Roadside readings were lower after trees were planted. A nearby road without new trees showed a similar decline during the same months.', 'What does the comparison suggest?', 'A shared factor might account for at least some of the decline.', 'The trees must have increased pollution on the other road.', 'The readings directly measure the effect of trees alone.'],
  ['A translator preserved word order in one version of a poem. In another version, she changed word order to preserve the rhythm. The poet preferred the latter.', 'What does the preference suggest here?', 'Preserving rhythm mattered more to the poet than preserving word order.', 'The poet valued literal word order most.', 'The translator kept the rhythm unchanged in both versions.'],
  ['A coach recorded the percentage of successful throws separately for beginners and advanced players. Both groups improved, yet the overall percentage fell when many new beginners joined.', 'How can the two results coexist?', 'The proportions of players in the two groups changed.', 'The percentage increased only for advanced players.', 'The number of unsuccessful throws fell in every group.'],
  ['A café ordered the same amount of bread on Monday and Tuesday. It sold more on Tuesday, leaving fewer loaves unsold at closing.', 'Which statement is supported?', 'The café had more unsold loaves on Monday.', 'The café ordered less bread on Tuesday.', 'Demand decreased on Tuesday.'],
  ['A paper argues that a new device works better in colder rooms. The reported experiment, however, tested the device at only one temperature.', 'What limits the paper’s claim?', 'The experiment did not compare performance across temperatures.', 'The experiment measured at too many temperatures.', 'The device was tested outdoors rather than indoors.'],
  ['A writer revised a story by shortening dialogue and adding details about the setting. Reviewers described the new version as more vivid.', 'What can be concluded from this report?', 'The reviewers found the revised version more vivid after two changes.', 'The setting details were proven to be the only important change.', 'The first version contained no dialogue.'],
  ['A city repaired lamps along one of two bus routes. Riders on that route reported feeling safer, but ridership stayed at its previous level.', 'What did change after the repair?', 'Reported feelings of safety.', 'The number of routes served.', 'The level of ridership.'],
  ['A farmer compared two seed types on adjoining plots. The plot with greater yield was also watered more often.', 'Why is it difficult to attribute the yield solely to seed type?', 'Watering frequency differed along with seed type.', 'The plots were too close to compare any yields.', 'Neither plot received enough water to grow.'],
  ['An author classified every scene by setting and then repeated the classification months later. The classifications agreed except in scenes that moved between locations.', 'What does the disagreement reveal?', 'Scenes with changing settings were harder to classify consistently.', 'The author forgot how every indoor scene ended.', 'The setting categories were inconsistent in all scenes.'],
  ['Early maps show a shallow crossing on the river. Later maps stop marking it after construction of a bridge nearby.', 'What is the strongest inference?', 'The bridge may have made the shallow crossing less useful to mark.', 'The river necessarily became deeper everywhere.', 'The early maps must have been drawn after the bridge opened.'],
  ['A survey asked volunteers which of two illustrations made a report clearer. A second survey asked a different group which illustration was more attractive.', 'Why might the surveys produce different choices?', 'They asked respondents to evaluate different qualities.', 'They used identical respondents and questions.', 'The survey with more questions must be correct.'],
  ['An office replaced fluorescent lamps with lamps that use less power per hour. Total electricity use did not fall because the lamps stayed on for longer.', 'Which idea explains the result?', 'Total use depends on duration as well as hourly power.', 'The new lamps used more power per hour.', 'The office kept the operating time constant.'],
]

const relationships: readonly (readonly [string, string, string, readonly [string, string, string]])[] = [
  ['The climb was steep.', 'the group reached the summit before sunset.', 'Nevertheless,', ['For instance,', 'Similarly,', 'In other words,']],
  ['Heavy rain flooded the path.', 'the organizers rerouted the walk.', 'Consequently,', ['In contrast,', 'For example,', 'Similarly,']],
  ['Several rooms were renovated.', 'the library gained a new entrance.', 'In addition,', ['Nevertheless,', 'Previously,', 'In other words,']],
  ['The specimens differed in size.', 'they were identical in color.', 'However,', ['Therefore,', 'For example,', 'In particular,']],
  ['Many objects can be repaired rather than discarded.', 'a broken hinge can be replaced without throwing away the cabinet.', 'For example,', ['By contrast,', 'Nevertheless,', 'Instead,']],
  ['The bus schedule was changed without notice.', 'several riders arrived after the last bus had left.', 'As a result,', ['On the contrary,', 'For instance,', 'In other words,']],
  ['The new lid keeps dust away from the samples.', 'it helps prevent the samples from being contaminated by dust.', 'In other words,', ['In contrast,', 'Nevertheless,', 'Previously,']],
  ['The first drawing shows the building from above.', 'the second shows the building from street level.', 'By contrast,', ['As a result,', 'In other words,', 'For example,']],
  ['The volunteers expected few visitors because of the storm.', 'attendance reached a record high.', 'Nonetheless,', ['Specifically,', 'As a result,', 'Similarly,']],
  ['The store has more floor space now.', 'it stays open later in the evening.', 'Furthermore,', ['However,', 'For example,', 'In other words,']],
  ['Many public records document migration.', 'shipping registers often name passengers arriving from abroad.', 'For instance,', ['On the other hand,', 'Consequently,', 'Eventually,']],
  ['The software could no longer read the damaged file.', 'the archivist restored the saved backup.', 'Therefore,', ['Similarly,', 'For example,', 'In other words,']],
  ['Two bridges on the proposed route are made of stone.', 'the bridge at the far end is made of steel.', 'In contrast,', ['Similarly,', 'For example,', 'Therefore,']],
  ['The first trial used a short waiting period.', 'the second trial also used a short waiting period.', 'Likewise,', ['In contrast,', 'Nevertheless,', 'Instead,']],
  ['The material expands under heat.', 'its volume increases as its temperature rises.', 'Put differently,', ['In contrast,', 'For example,', 'In the meantime,']],
  ['Bicycles weigh less than most motor vehicles.', 'they can still be difficult to carry up several flights of stairs.', 'Even so,', ['As a consequence,', 'For instance,', 'That is,']],
  ['The team first tested the sensor in a dry chamber.', 'it repeated the test in a humid chamber.', 'Next,', ['Earlier,', 'For example,', 'In other words,']],
]

type Conventions = readonly [string, string, readonly [string, string, string]]
const conventions: Conventions[] = [
  ['The catalog of maps _____ on the top shelf.', 'belongs', ['belong', 'are belonging', 'have belonged']],
  ['The expenses listed in the invoice _____ higher than expected last month.', 'were', ['was', 'has been', 'is']],
  ['The writer revised the _____ introduction before handing in her single report.', "report's", ['reports', "reports'", 'report is']],
  ['By the time the alarm sounded yesterday, the crew _____ the building.', 'had already left', ['has already left', 'already leaves', 'will already leave']],
  ['Neither of the two routes _____ a stop near the school.', 'includes', ['include', 'are including', 'have included']],
  ['Two _____ lights were replaced before either truck returned to service.', "trucks'", ["truck's", 'trucks', 'truck']],
  ['The meeting ended early _____ everyone had already voted.', 'because', ['unless', 'although', 'whereas']],
  ['The schedule lists three _____ inspection, cleaning, and delivery.', 'tasks:', ['tasks;', 'tasks,', 'tasks']],
  ["The team's primary goal, unlike its earlier objectives, _____ clearly defined.", 'was', ['were', 'have been', 'are being']],
  ['The editor removed the repeated phrase _____ the sentence became easier to read.', 'so', ['unless', 'before', 'whereas']],
  ['After submitting the application, _____ waited for a response.', 'Nora', ["Nora's documents", "a response", 'the application']],
  ['The students finished assembling the kits. _____ then labeled every box.', 'They', ['It', 'He', 'She']],
  ['The telescope is powerful, _____ the clouds prevented any observations.', 'but', ['so', 'for', 'nor']],
  ['The sculpture _____ is now part of the permanent collection.', 'that the museum purchased', ['that the museum purchased,', ', that the museum purchased,', 'that the museum, purchased']],
  ['Each of the interviews _____ a different aspect of the same event.', 'describes', ['describe', 'were describing', 'have described']],
  ['After the delivery truck arrived _____ the staff moved the boxes indoors.', ',', [';', ':', '.']],
  ['The researchers intend to collect the samples, analyze the results, and _____ their findings.', 'publish', ['publishing', 'published', 'publication of']],
]

function makeItem(domain: string, key: string, row: ReadingItem, index: number): Question {
  const [passage, stem, choices, explanation, difficulty] = row
  const answer = index % choices.length
  const options = choices.map((_, position) => choices[(position - answer + choices.length) % choices.length])
  return { id: `NEON-RW-${key}-${index + 1}`, subject: 'lin', topic: domain, difficulty,
    text: passage ? `${passage}\n\n${stem}` : stem, options, answer, explanation }
}

const complete = 'Which choice completes the text so that it conforms to the conventions of Standard English?'
const transition = 'Which choice completes the text with the most logical transition?'
export const SAT_READING_PRACTICE: Question[] = [
  ...evidence.map(([passage, stem, correct, ...wrong], index) =>
    makeItem('Information and Ideas', 'evidence', [passage, stem, [correct, ...wrong, EVIDENCE_DISTRACTORS[index]], correct, [1, 2, 3][index % 3] as 1 | 2 | 3], index)),
  ...vocabulary.map((row, index) => makeItem('Craft and Structure', 'vocabulary', row, index)),
  ...relationships.map(([before, after, correct, wrong], index) =>
    makeItem('Expression of Ideas', 'transition', [`${before} _____ ${after}`, transition, [correct, ...wrong],
      'The transition expresses the relationship established by the two statements.', [2, 1, 3][index % 3] as 1 | 2 | 3], index)),
  ...conventions.map(([passage, correct, wrong], index) =>
    makeItem('Standard English Conventions', 'conventions', [passage, complete, [correct, ...wrong],
      `The completed sentence uses “${correct}” to fit its grammatical structure.`, [1, 2, 3][index % 3] as 1 | 2 | 3], index)),
]
