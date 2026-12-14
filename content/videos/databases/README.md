# Box Office

Five video scripts for the [Databases course](../../lessons/databases.json). Nell runs the ticket window. Dev maintains the booking system. Nell knows exactly how the shop works and keeps catching Dev answering a slightly different question.

**Visual rule.** Start on a physical object. Slide it into a table row, keep the values visible during the query, then return to the window for the consequence. Hold the picture for a prediction before revealing each result. Each chapter starts a fresh example unless it explicitly continues one.

**Demo rehearsal.** Run `bun content/videos/databases/verify.ts` with DuckDB 2.0.1 on PATH. It executes the lesson cards in order and checks the final rows in each demo. Use the SQL from the linked lessons on screen. The network diagrams are simulations. Record chapter times after the voice edit.

## 1 · SQL for beginners — Two tickets for Jo

Beginner · Aim for 4 minutes · Thumbnail shows two identical name slips over different seats. **WHICH JO?**

### [Tables, rows and keys](https://dunderquest.com/learn/databases/tables-and-keys/)

*The shutter goes up. A hand slides a slip under it. Nell reaches for a ticket, stops, and holds up two.*

**Nell** — Picking up for Jo? Great. Which one of you is sitting in B four?

**Dev** — Ask the computer.

**Nell** — I did. It said both of them were called Jo. I got that far with a pencil.

*Flatten the tickets into two rows. Leave the id column covered.*

**Dev** — Let’s build the smallest useful ticket database. One show. One row for each ticket. Put the name in one column and the seat in another. Now read down the name column. How many rows would you keep if you asked for Jo?

**Nell** — Two. Oh, hang on. There’s a number on the back of the slip. Eight.

*Uncover ids 7 and 8. Run the lookup. Fade the rejected row first, then hide the columns outside SELECT.*

**Dev** — Watch the two jobs this query does. Where the id equals eight, keep that row. Select seat, and all you get back is the bit we need.

**Nell** — B five. How do I know eight won’t turn up again?

**Dev** — See those words, primary key? The database refuses another ticket with the same id. Try leaving the id empty here and it refuses that too.

**Nell** — Good. Eight wants Josephine on the ticket. If I change every Jo in the building, we’ll be here all night.

*Run the correction. Hold on Jo and Josephine side by side.*

**Dev** — Same filter. Different verb. Update ticket eight. The name changes, and the number on the back still finds it.

### [SQL joins and sales totals](https://dunderquest.com/learn/databases/joins-and-totals/)

*Cut to a fresh receipt roll. Lee has bought two tickets. Put a single fan card beside the two sales.*

**Nell** — Next question. How many people bought those tickets?

**Dev** — The sales just say buyer one. Our fan list says one is Lee. Join the tables where those numbers match. Follow my finger from Lee to the first sale. Twenty. Now try the second.

**Nell** — Thirty. You’ve printed Lee twice.

**Dev** — Exactly. The join gives us one row for every matching pair. Count the rows and you get two tickets. Count distinct buyer ids and you get one buyer. Add the prices and you get fifty.

**Nell** — So if I ask how many people are coming, what do you tell me?

*Hold on the two tickets. One disappears into an envelope marked Gift.*

**Dev** — I can tell you who paid. I can’t tell you who’s coming. That second ticket might be a present.

### The empty match

**Nell** — Kim’s on the fan list too. I want a report with everyone on it, even people who haven’t bought anything.

**Dev** — Put fans on the left and use a left join. Now Kim keeps a place. Look across to the sales side. There’s no matching sale, so those fields are null.

**Nell** — I can see a row. If I count rows, does Kim get a ticket?

**Dev** — On your report, yes. Count the buyer id on the sales side instead. That skips the empty match. Two for Lee. Zero for Kim.

**Nell** — And one for whoever’s about to ask me if we’ve got anything left.

*The seat map clicks down to one light.*

## 2 · OLTP vs OLAP — Who got the last seat?

Intermediate · Aim for 2–3 minutes · Thumbnail splits one green seat from a wall of sales totals. **ONE SEAT LEFT**

### [OLTP at the window](https://dunderquest.com/learn/databases/oltp-vs-olap/)

*Two requests for seat seven arrive one after the other. Freeze the second just outside the window.*

**Nell** — I’ve got a buyer at the counter and a buyer online. Both saw the last seat. Which one gets it?

**Dev** — Here the counter request runs first. See the two conditions? Find seat seven, and only change it if it’s still for sale. The update hands us back seven. We commit. Now let the online request through.

**Nell** — Same seat. Same button. What comes back?

*Repeat the query. Hold an empty result panel beside the earlier seven.*

**Dev** — No row. The seat exists, but the second condition doesn’t hold anymore. This is online transaction processing, or O L T P. Lots of small jobs where somebody’s waiting for an answer.

### OLAP in the back office

**Nell** — The tour manager’s waiting too. She wants the winning city.

**Dev** — By revenue? Pull all the sold seats together by city and add their prices. Bath made thirty. York made twenty. Now imagine doing that for every night of the tour.

*Pull back from one seat to the entire tour calendar. Stack the receipts by city.*

**Nell** — Same database, same SQL. Why give that a different name?

**Dev** — The job changed. We’re summarizing a history of sales. That’s online analytical processing, or O L A P. We might run both jobs here. If the tour report starts slowing down checkout, we can analyze a separate export.

### [Transactions](https://dunderquest.com/learn/databases/transactions/)

*Reset to a new show with two paper tickets. Tick stock down to one. Jam the receipt printer for comic punctuation. Show an on-screen database error separately.*

**Nell** — Say the database can’t save the receipt. We already took a ticket out of stock. Did we just lose it?

**Dev** — Let’s rehearse that failure. Begin a transaction. Reduce stock. Add receipt forty-one. Now roll the whole thing back. Count the tickets.

**Nell** — Two. And forty-one’s gone. Can we try again?

**Dev** — Same steps. This time commit. One left, one receipt. That all-or-nothing behavior is atomicity.

**Nell** — Someone wants a pair. We’ve got one. Can I wrap that in a transaction and hope?

**Dev** — You still need a rule. Only subtract two where at least two remain. If the update returns nothing, stop before adding the receipt. And if two transactions conflict, handle that failure too.

**Nell** — Fine. One left. I’ll tell the queue.

*Pull back to reveal the queue stretching around the block.*

## 3 · DuckDB and Parquet — Can a laptop settle the tour?

Intermediate · Aim for 2–3 minutes · Thumbnail shows a tiny laptop beside a tower of tickets. **WHO WON?**

### [Indexes and scans](https://dunderquest.com/learn/databases/indexes-and-scans/)

*The gate scanner beeps on code 82. Drop a stack of 100,000 stubs onto the desk.*

**Nell** — Find eighty-two in there. Then tell me how many people sat in each section.

**Dev** — Two jobs again. I’ve numbered these from zero through ninety-nine thousand nine hundred and ninety-nine. Four sections, taking turns. How many tickets match that code?

**Nell** — One. Please tell me you’re not going to look through the whole pile.

**Dev** — An index gives the database a way to find a code directly. It costs space and takes work to maintain. Let’s ask DuckDB what it plans to do.

*Show EXPLAIN from the rehearsal. Highlight the actual scan type.*

**Nell** — That says sequential scan. Didn’t you just make an index?

**Dev** — I did. The engine still gets to choose. This is the proposed plan on our setup. To see what actually ran, use explain analyze. Try that on your second question.

**Nell** — Every ticket counts for that one.

**Dev** — Right. And each section has twenty-five thousand tickets. Reading just the section column gets us the counts without looking up a single code.

### [DuckDB and Parquet](https://dunderquest.com/learn/databases/duckdb-and-parquet/)

*Close the gate. Put three sales on a laptop. York 20, Bath 30, York 25.*

**Nell** — I’ve got the tour export. Where’s the database server?

**Dev** — For this job DuckDB runs right on the laptop. Let’s make a little version of your export. Copy these rows to a fresh Parquet file. Parquet groups values by column inside each chunk of rows.

*Separate city, price and seat into three strips. Fold the seat strip away.*

**Dev** — We want York’s revenue. Which strips do we need?

**Nell** — City to find York. Price to do the adding. Nobody cares where they sat.

**Dev** — Exactly. DuckDB can read those columns directly from the file. Twenty plus twenty-five. Forty-five.

### Two ways to win

**Nell** — Put both cities on the board. York wins. Why’s Bath asking for a trophy?

**Dev** — Check the ticket counts. York made forty-five across two tickets. Bath made thirty on one. Who got more per ticket?

*Hold on the division before revealing 22.50 and 30.*

**Nell** — Bath. I’ll give them the smaller trophy. Now the manager wants to know how many different people came back for another night.

## 4 · Data lakes explained — Why the tour totals disagree

Intermediate to advanced · Aim for 3½ minutes · Thumbnail shows two file drawers feeding a receipt with a question mark. **WHERE’S THE FEE?**

### [Data lake or warehouse?](https://dunderquest.com/learn/databases/data-lakes/)

*Three envelopes hit the counter. Ticket sales, gate scans and a request for yesterday’s revenue.*

**Nell** — We sent the manager a perfectly good spreadsheet yesterday. Now she wants to know who came twice. I’d have to go back through all the files.

**Dev** — Good thing we kept them. Picture a shared store with the original exports from every venue. Sales tables, scanner logs, even the seating plans. That’s the idea of a data lake. We can come back with questions nobody thought to ask on opening night.

**Nell** — Like who put a seat behind a pillar?

**Dev** — Exactly. Usually those files live in object storage. We’ll use a folder on this laptop. Keep a catalog so people can find the right dataset, see who owns it and tell what the columns mean.

**Nell** — And keep the names off the public scoreboard.

**Dev** — Yes. Limit who can read the raw files. Give the manager a table with a clear definition of daily sales. That’s a job for a data warehouse. We can feed it from the lake.

### Open just one drawer

*Run COPY on three sales. The folder tree splits by day. Leave the price tags visible.*

**Nell** — Yesterday was day two. Do we have to open everything?

**Dev** — Look at those paths. We partitioned by day. DuckDB can see the day in the folder name. Ask for day two and it can skip day one entirely. That’s partition pruning.

**Nell** — Bath, thirty. York, twenty-five. Fifty-five. Let’s make a folder for every customer as well.

**Dev** — How many tiny files would we end up opening for a tour report? Choose a split that helps the questions we ask often. Now save one row per day.

### [What the totals leave out](https://dunderquest.com/learn/databases/reporting-grain/)

*Switch to the buyer example. Pin Jo to Monday, then Jo and Sam to Tuesday.*

**Nell** — One buyer on Monday. Two on Tuesday. Three buyers.

**Dev** — Cover up the names. Could you prove that?

*Reveal the two Jo cards and slide them together.*

**Nell** — Two different buyers. Jo bought on both days. We need the original buyer ids to answer that one. And we still need gate scans to know who actually came back.

### [When a file changes shape](https://dunderquest.com/learn/databases/schema-evolution/)

*Fresh batches. The older file has two columns. The newer file swaps them and adds fee.*

**Dev** — Last delivery. One venue started reporting fees. Watch what happens when we tell DuckDB to combine columns by name.

**Nell** — The prices line up again. Twenty and thirty. One fee of three and a blank. So we took fifty-three?

**Dev** — What did the old venue charge?

*Hold an empty cell. Offer zero and unknown. Reveal NULL.*

**Nell** — We don’t know. Fifty in base sales. Three in reported fees. Fee coverage, one out of two.

**Dev** — That’s a report I’d send. Keep the old files. When we learn what the missing fee meant, we can rebuild it.

**Nell** — I’ve got another mystery. I just sold a seat and the screen upstairs says it’s available.

## 5 · Distributed databases — Did that booking go through?

Advanced · Aim for 3 minutes · Thumbnail shows one ticket between two contradictory screens. **SOLD OR FREE?**

### [Replication lag](https://dunderquest.com/learn/databases/replication-lag/)

*Draw two screens and a moving envelope. Label the diagram “Simulation with local tables”. Stop the envelope halfway.*

**Nell** — Downstairs says sold. Upstairs says free. Which screen is lying?

**Dev** — Upstairs is showing an older answer. The primary took the sale. The replica started with a copy and gets changes afterward. We’ve paused the update on its way upstairs.

**Nell** — I could make the screen wait a second.

**Dev** — What if the change takes two? For a buyer who needs to see their own booking, we can read from the current primary or wait until the replica has applied that write.

*Deliver the envelope. Then cancel downstairs and pause again.*

**Nell** — Now the upstairs screen is hiding a seat we could sell. So copying the data gives us more places to read, and a new question about how fresh the answer is.

### [Sharding and hot spots](https://dunderquest.com/learn/databases/sharding/)

*Replace the two matching screens with two sales trays, marked even and odd. Deal the three bookings by venue.*

**Dev** — Let’s change the arrangement. Each venue now has one home tray. Even venue numbers go left. Odd ones go right. We’ve split ownership across shards.

**Nell** — Venue seventeen goes right. But if everyone wants venue two, the left tray still gets buried.

**Dev** — That’s a hot spot. And a tour average needs information from both trays. The left side averages twenty-five. The right side averages ten. What would you put on the report?

**Nell** — Seventeen fifty?

*Put two tickets on the left pan of a balance and one on the right.*

**Nell** — Wait. We gave one cheap seat as much say as two expensive ones. Send the totals and counts. Sixty across three tickets. Twenty each on average.

### [The reply that never arrived](https://dunderquest.com/learn/databases/safe-retries/)

*Return to the window. The database commits request nine. Tear the reply envelope in half before it reaches the buyer.*

**Nell** — My screen timed out. If I press again, am I buying two tickets?

**Dev** — Here’s what the buyer couldn’t see. The booking went through. Only the reply went missing. We need to recognize the same request when it comes back.

**Nell** — Like the number on the back of Jo’s slip?

**Dev** — This time the client picks the number before sending anything. Same intended purchase, same key. Try request nine again. The unique key prevents another insert. Fetch the saved seat and compare it with the request.

**Nell** — B four again. Same answer. What if I ask for C two with that number?

**Dev** — Reject the mismatch. A new purchase gets a new key. And if there’s a separate payment service, it needs duplicate protection too.

*The printer feeds one ticket. A second press lights up the same receipt on screen. The printer stays silent.*

**Nell** — That’s the first time I’ve been pleased to hear absolutely nothing from that printer.

## Production references

- [DuckDB and Parquet](https://duckdb.org/docs/stable/data/parquet/overview), [Hive partitioning](https://duckdb.org/docs/stable/data/partitioning/hive_partitioning) and [combining schemas](https://duckdb.org/docs/stable/data/multiple_files/combining_schemas)
- [Data lakes and warehouses](https://aws.amazon.com/what-is/data-lake/)
- [Replication tradeoffs](https://www.postgresql.org/docs/current/high-availability.html) and [shard key selection](https://www.mongodb.com/docs/manual/core/sharding-shard-key/)
