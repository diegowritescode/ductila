# GitHub outage of 21–22 October 2018: verified notes

Retrieved 2026-12-18. I downloaded each page's raw HTML with curl, extracted the text, and copied quotes from that text. No summarizing model sat between the page and the quotes. Every line starting with `>` is verbatim. The tag at its end names the source. A script checked every blockquote against the saved source text (see "Method" at the end). The four diagrams are images: their words are transcribed by eye and tagged `[S1-img]`. Anything I worked out myself is labeled **derived** or **my inference**.

---

## 0. Sources

| Tag | Source | Status |
|---|---|---|
| S1 | "October 21 post-incident analysis", Jason Warner, dated "October 30, 2018" (page also says "Updated December 19, 2021"). Old URL `https://github.blog/2018-10-30-oct21-post-incident-analysis/` returns 301 to `https://blog.github.com/news-insights/company-news/oct21-post-incident-analysis/` (also the canonical link). `https://github.blog/news-insights/company-news/oct21-post-incident-analysis/` returns 301 to the same place. | Read in full. The body text matches the Wayback copy of 2018-11-01 exactly (`https://web.archive.org/web/20181101000236/https://blog.github.com/2018-10-30-oct21-post-incident-analysis/`). The 2018 diagram files and today's are byte-identical (same SHA-1), so the 2021 update changed neither text nor diagrams. |
| S1-img | The four diagrams in S1: `network-architecture.png`, `normal-topology.png`, `invalid-topology.png`, `recovery-flow.png` (under `https://blog.github.com/wp-content/uploads/2018/10/`) | Viewed; text transcribed by eye; alt texts copied verbatim |
| S2 | Preliminary post "October 21 Incident Report", Jason Warner. `https://blog.github.com/2018-10-21-october21-incident-report/` → `https://blog.github.com/news-insights/company-news/october21-incident-report/` | Read in full. The blog dates it "October 21, 2018", but S1 says it was published at 07:46 UTC on 22 October (see §1). |
| S3 | "October 22 Incident Update", Jason Warner, dated "October 22, 2018". `https://github.blog/news-insights/incident-update/` (canonical: `https://blog.github.com/news-insights/the-library/incident-update/`) | Read in full (2 short paragraphs) |
| S4 | The 2018 status page (`status.github.com/messages`), Wayback copy taken 2018-10-24 02:24:47 UTC: `https://web.archive.org/web/20181024022447/https://status.github.com/messages` | Read in full. Severity per message comes from the HTML `data-status` attribute (good / minor / major). |
| S5 | Today's status page entry for the same incident: `https://www.githubstatus.com/incidents/6swlsy1h3wy9` ("Incident on 2018-10-21 23:09:19 UTC") | Read in full. Same messages as S4, with seconds. |
| S6 | @githubstatus tweets linked from S1 (text from X's oEmbed endpoint; times decoded from the tweet IDs) | 6 tweets checked; all match S4/S5 |
| S7 | Background only, not about this incident: "MySQL High Availability at GitHub", Shlomi Noach, June 20, 2018, updated May 21, 2020. `https://github.blog/engineering/infrastructure/mysql-high-availability-at-github/` | Relevant passages read. S1 links to it. |
| SEC-HN1 | **Secondary.** Hacker News thread on S1: `https://news.ycombinator.com/item?id=18341339` (2018-10-30, 464 points) | Comments searched by keyword, not read in full |
| SEC-HN2 | **Secondary.** Hacker News thread on S2: `https://news.ycombinator.com/item?id=18272928` (submitted 2018-10-22T08:01:22Z, 275 points) | Comments searched by keyword |
| SEC-REG | **Secondary.** The Register, "GitHub lost a network link for 43 seconds, went TITSUP for a day", 31 Oct 2018: `https://www.theregister.com/2018/10/31/github_lost_a_network_link_for_43_seconds_went_titsup_for_a_day/` | Read. It contains errors (see §8). |

**Could not fetch:** `status.github.com/messages/2018-10-21` has no Wayback copy. The Wayback copy of `status.github.com/messages/2018-10-22` returned HTTP 503. Neither matters: the weekly page (S4) and S5 cover both days completely. I did not use the tweet pages on X; the oEmbed text was enough.

---

## 1. Timeline (UTC, as S1 gives it)

Each entry below is an S1 heading (S1 writes them as "2018 October 21 22:52 UTC"). Status-page lines come from S4/S5.

**21 Oct 22:52 (trigger and failover)**
> At 22:52 UTC on October 21, routine maintenance work to replace failing 100G optical equipment resulted in the loss of connectivity between our US East Coast network hub and our primary US East Coast data center. — [S1]

> During the network partition described above, Orchestrator, which had been active in our primary data center, began a process of leadership deselection, according to Raft consensus. The US West Coast data center and US East Coast public cloud Orchestrator nodes were able to establish a quorum and start failing over clusters to direct writes to the US West Coast data center. — [S1]

> When connectivity was restored, our application tier immediately began directing write traffic to the new primaries in the West Coast site. — [S1]

**21 Oct 22:54 (alerts), with 23:02 inside it**
> Our internal monitoring systems began generating alerts indicating that our systems were experiencing numerous faults. — [S1]

> By 23:02 UTC, engineers in our first responder team had determined that topologies for numerous database clusters were in an unexpected state. Querying the Orchestrator API displayed a database replication topology that only included servers from our US West Coast data center. — [S1]

**21 Oct 23:07 (deploys locked), with 23:09 and 23:11 inside it**
> By this point the responding team decided to manually lock our internal deployment tooling to prevent any additional changes from being introduced. At 23:09 UTC, the responding team placed the site into yellow status. This action automatically escalated the situation into an active incident and sent an alert to the incident coordinator. At 23:11 UTC the incident coordinator joined and two minutes later made the decision change to status red. — [S1]

Status page: 23:09:19 "minor" (yellow), 23:13:31 "major" (red).
> 2018-10-21 23:09:19 - We are investigating reports of elevated error rates. — [S5]

> 2018-10-21 23:13:31 - We are investigating reports of service unavailability. — [S5]

**21 Oct 23:13 (database engineers paged)**
> It was understood at this time that the problem affected multiple database clusters. Additional engineers from GitHub’s database engineering team were paged. — [S1]

> This effort was challenging because by this point the West Coast database cluster had ingested writes from our application tier for nearly 40 minutes. — [S1]

(See §8: 22:52 to 23:13 is only 21 minutes.)

**21 Oct 23:19 (jobs paused)**
> We made an explicit choice to partially degrade site usability by pausing webhook delivery and GitHub Pages builds instead of jeopardizing data we had already received from users. — [S1]

**22 Oct 00:05 (recovery plan)**
> Our plan was to restore from backups, synchronize the replicas in both sites, fall back to a stable serving topology, and then resume processing queued jobs. We updated our status to inform users that we were going to be executing a controlled failover of an internal data storage system. — [S1]

> 2018-10-22 00:05:37 - We're failing over a data storage system in order to restore access to GitHub.com. — [S5]

**22 Oct 00:41 (restores started)**
> A backup process for all affected MySQL clusters had been initiated by this time and engineers were monitoring progress. — [S1]

**22 Oct 06:51 (first clusters restored)**
> Several clusters had completed restoration from backups in our US East Coast data center and begun replicating new data from the West Coast. — [S1]

> the status page was updated to set an expectation of two hours as our estimated time of recovery. — [S1]

> 2018-10-22 06:51:50 - We are currently in the later stages of a restore operation, with the aim of serving fully consistent data within the next 2 hours. — [S5]

**22 Oct 07:46 (preliminary blog post)**
> GitHub published a blog post to provide more context. We use GitHub Pages internally and all builds had been paused several hours earlier, so publishing this took additional effort. — [S1]

The status page linked the post at 08:19:
> 2018-10-22 08:19:00 - Our restore operations are still on track to serve consistent data within the hour. We've posted an update at https://blog.github.com/2018-10-21-october21-incident-report/. — [S5]

**22 Oct 11:12 (all primaries back in the East)**
> All database primaries established in US East Coast again. This resulted in the site becoming far more responsive as writes were now directed to a database server that was co-located in the same physical data center as our application tier. — [S1]

**22 Oct 13:15 (peak traffic; more replicas)**
> By now, we were approaching peak traffic load on GitHub.com. — [S1]

> It was clear that replication delays were increasing instead of decreasing towards a consistent state. We’d begun provisioning additional MySQL read replicas in the US East Coast public cloud earlier in the incident. — [S1]

**22 Oct 16:24 (back to the original topology; status still red)**
> Once the replicas were in sync, we conducted a failover to the original topology, addressing the immediate latency/availability concerns. As part of a conscious decision to prioritize data integrity over a shorter incident window, we kept the service status red while we began processing the backlog of data we had accumulated. — [S1]

**22 Oct 16:45 (backlog processing)**
> There were over five million hook events and 80 thousand Pages builds queued. — [S1]

> As we re-enabled processing of this data, we processed ~200,000 webhook payloads that had outlived an internal TTL and were dropped. Upon discovering this, we paused that processing and pushed a change to increase that TTL for the time being. — [S1]

**22 Oct 23:03 (green)**
> All pending webhooks and Pages builds had been processed and the integrity and proper operation of all systems had been confirmed. The site status was updated to green. — [S1]

> 2018-10-22 23:03:57 - Everything operating normally. — [S5]

### Total duration: "24 hours and 11 minutes" is **confirmed**
> Last week, GitHub experienced an incident that resulted in degraded service for 24 hours and 11 minutes. — [S1]

> Connectivity between these locations was restored in 43 seconds, but this brief outage triggered a chain of events that led to 24 hours and 11 minutes of service degradation. — [S1]

**Derived:** 21 Oct 22:52 to 22 Oct 23:03 is exactly 24 h 11 min, so the duration runs from the partition to the green status. S3 rounds the end time:
> As of Monday at 23:00 UTC, all GitHub services are back to normal. — [S3]

### Status-page timeline (S4/S5), useful for an in-game clock
Severity from S4's HTML: 23:09:19 minor; 23:13:31 through 18:26:41 major (29 messages); 18:40:20 through 22:23:07 minor; 23:03:57 good. Selected lines beyond those above:
> 2018-10-22 09:47:03 - We continue to monitor restores which are taking longer than anticipated. We estimate they will be caught up in an hour and a half. — [S5]

> 2018-10-22 11:56:52 - The majority of restore processes have completed. We anticipate all data stores will be fully consistent within the next hour. — [S5]

> 2018-10-22 16:45:19 - We have resumed delivery of webhooks and will continue to monitor as we process a delayed backlog of events. — [S5]

> 2018-10-22 16:51:27 - We have resumed Pages builds and will continue to monitor as we process a delayed backlog of events. — [S5]

> 2018-10-22 17:32:55 - We have temporarily paused delivery of webhooks while we address an issue. We are working to resume delivery as soon as possible. — [S5]

> 2018-10-22 18:09:34 - Webhook delivery remains paused while we work through an issue. We are currently deploying a fix, and expect to resume delivery soon. — [S5]

> 2018-10-22 18:26:41 - We have resumed webhook delivery and will continue to monitor as we process the backlog of events. — [S5]

> 2018-10-22 22:23:07 - Webhook deliveries have caught up, and we continue working through the backlogs for Pages builds as the site recovers. — [S5]

> This incident affected: API Requests, Issues, and Pages. — [S5]

**My inference (unverified):** the 17:32–18:26 webhook pause is probably the TTL episode that S1 describes at 16:45 ("we paused that processing and pushed a change to increase that TTL"). S1 gives no time for that pause, and the status page only says "an issue".

**Derived from S4:** status was red (major) for about 19 h 27 min (23:13:31 to 18:40:20). Webhooks needed about 5 h 38 min to drain after resuming (16:45:19 to 22:23:07). S1 says red was kept at 16:24 and that "we remained in degraded status" afterwards, but never gives the time of the red-to-yellow change. Only the status page shows it (18:40).

---

## 2. Trigger: the network partition

All three numbers are **confirmed**: 22:52 UTC, 100G, 43 seconds. The locations are confirmed in GitHub's exact words, "our US East Coast network hub and our primary US East Coast data center".
> At 22:52 UTC on October 21, routine maintenance work to replace failing 100G optical equipment resulted in the loss of connectivity between our US East Coast network hub and our primary US East Coast data center. — [S1]

> Connectivity between these locations was restored in 43 seconds — [S1]

S1 sets this up as a known, accepted risk:
> Despite the layers of redundancy built into the physical and logical components in this design, it is still possible that sites will be unable to communicate with each other for some amount of time. — [S1]

S1's network diagram shows the layout:
> A high-level depiction of GitHub's network architecture, including two physical datacenters, 3 POPS, and cloud capacity in multiple regions connected via peering. — [S1 alt text]

Boxes in that diagram [S1-img]: "Public Internet"; "POP/HUB West Coast USA", "POP/HUB East Coast USA", "POP Amsterdam" (each with "Peers"); "Datacenter West coast, USA" under the West hub; "Datacenter East coast, USA" under the East hub; "cloud-us-west", "cloud-us-east", "cloud-apac".

S2, the preliminary post, uses the same words:
> At 10:52 pm Sunday UTC, multiple services on GitHub.com were affected by a network partition and subsequent database failure resulting in inconsistent information being presented on our website. — [S2]

**Not stated:** the vendor or model of the optical equipment; why the maintenance cut that link; whether the maintenance was planned for that hour.

---

## 3. Database topology and the failover

**Clusters, sizes, replicas, sharding**
> GitHub operates multiple MySQL clusters varying in size from hundreds of gigabytes to nearly five terabytes, each with up to dozens of read replicas per cluster to store non-Git metadata — [S1]

> Different data across different parts of the application is stored on various clusters through functional sharding. — [S1]

**Where writes and reads go**
> To improve performance at scale, our applications will direct writes to the relevant primary for each cluster, but delegate read requests to a subset of replica servers in the vast majority of cases. — [S1]

(The read share is "the vast majority of cases". S1 gives no percentage.)

**Orchestrator and Raft**
> We use Orchestrator to manage our MySQL cluster topologies and handle automated failover. Orchestrator considers a number of variables during this process and is built on top of Raft for consensus. It’s possible for Orchestrator to implement topologies that applications are unable to support, therefore care must be taken to align Orchestrator’s configuration with application-level expectations. — [S1]

**Who formed the quorum and what they did** (quoted in §1 at 22:52): the "US West Coast data center and US East Coast public cloud Orchestrator nodes" formed the quorum. S1 continues:
> Orchestrator proceeded to organize the US West Coast database cluster topologies. — [S1]

**Why the East could not simply take the primaries back**
> The database servers in the US East Coast data center contained a brief period of writes that had not been replicated to the US West Coast facility. Because the database clusters in both data centers now contained writes that were not present in the other data center, we were unable to fail the primary back over to the US East Coast data center safely. — [S1]

> Additionally, there were the several seconds of writes that existed in the East Coast cluster that had not been replicated to the West Coast and prevented replication of new writes back to the East Coast. — [S1]

**How much data on each side** (as exact as S1 gets)
- East-only writes, never replicated to the West: "a brief period of writes", "several seconds of writes", "a few seconds of database writes", and one concrete number:
> The total number of writes that were not replicated to the West Coast was relatively small. For example, one of our busiest clusters had 954 writes in the affected window. — [S1]

> Ultimately, no user data was lost; however manual reconciliation for a few seconds of database writes is still in progress. — [S1]

- West-only writes: "nearly 40 minutes" (quoted at 23:13 above), plus:
> we decided that the 30+ minutes of data written to the US West Coast data center prevented us from considering options other than failing-forward in order to keep user data safe. — [S1]

S1 gives no total count across clusters and no exact number of seconds.

**Diagrams [S1-img]**
- "Normal Topology": circles "US West" and "US East". In US East: "primary" and two "replica" inside "MySQL", plus "jobs", "notifications", "pages", "github.com", "Orchestrator". In US West: two "replica" inside "MySQL", plus "notifications", "pages", "Orchestrator". Arrows run from the East primary to the West replicas. A line between the regions is labeled "Latency 60ms".
> In the normal topology, all apps perform reads locally with low latency. — [S1 alt text]
- "Invalid Topology": "primary" and one "replica" in US West; the US East "primary" crossed out; dashed (broken) lines between the regions; "Latency 60ms".
> In the invalid topology, replication from US West to US East is broken and apps are unable to read from current replicas as they depend on low latency to maintain transaction performance. — [S1 alt text]

**Background from S7 (GitHub's own design write-up from June 2018, not about this incident)**
> We have one or two orchestrator nodes per data center. — [S7]

> Our orchestrator node deployment is such that no single data center makes a majority, and any n-1 DCs do. — [S7]

> Should there be a primary in an isolated DC, orchestrator will initiate the failover to replace it with a server in one of the available DCs. We mitigate DC isolation by delegating the decision making to the quorum in the non-isolated DCs. — [S7]

> We have set our timeout at a reasonably low value: 500ms. — [S7] (the semi-synchronous replication timeout)

> We enable semi-sync on local DC replicas, and in the event of a primary’s death, we expect (though do not strictly enforce) a lossless failover. Lossless failover on a complete DC failure is costly and we do not expect it. — [S7]

**My inference:** S7 shows the 22:52 failover was the system doing what it was designed to do: the isolated DC's primary was replaced from another DC by the quorum outside it. S7 also explains why some East writes never reached the West: semi-sync covered only local replicas. S1 itself says "Orchestrator’s actions behaved as configured" (§6). S1 does not tie the unreplicated writes to semi-sync. That link is mine. The current S7 says "primary" where the 2018 text said "master" (SEC-HN1 quotes the older wording).

---

## 4. The latency effect

**The only number is a diagram label.** Both topology diagrams label the link between "US West" and "US East" **"Latency 60ms"** [S1-img]. The label does not say whether 60 ms is one-way or round trip, and the text of S1 gives no millisecond figure at all.

**What the text says**
> However, applications running in the East Coast that depend on writing information to a West Coast MySQL cluster are currently unable to cope with the additional latency introduced by a cross-country round trip for the majority of their database calls. This decision would result in our service being unusable for many users. We believe that the extended degradation of service was worth ensuring the consistency of our users’ data. — [S1]

> This resulted in slow site load times for pages that had to execute a write operation over a cross-country link, but pages reading from those database clusters would return up-to-date results if the read request landed on the newly restored replica. — [S1] (06:51)

> Leader-election within a region is generally safe, but the sudden introduction of cross-country latency was a major contributing factor during this incident. — [S1]

The recovery diagram's note on step 1 [S1-img], verbatim including its spelling: "The site is in an unsupported topology: apps don’t support crosssite latencies to MySQL master".

**Stale reads, a second user-visible effect**
> While this improved performance substantially, there were still dozens of database read replicas that were multiple hours delayed behind the primary. These delayed replicas resulted in users seeing inconsistent data as they interacted with our services. We spread the read load across a large pool of read replicas and each request to our services had a good chance of hitting a read replica that was multiple hours delayed. — [S1] (11:12)

> During this time, information displayed on GitHub.com is likely to appear out of date; however no data was lost. — [S2]

> Git repository data remains unaffected and has been available throughout the incident. — [S2]

**Not stated:** round-trip time per call; how many database calls a page makes; request timeouts; error rates; how many users were affected.

**Derived:** the primaries were in the West from the 22:52 failover until the 11:12 entry ("All database primaries established in US East Coast again"). That is roughly 12 h 20 min, though clusters may have moved back one by one before 11:12 (S1 does not say).

---

## 5. The recovery

**Integrity over availability**
> Guarding the confidentiality and integrity of user data is GitHub’s highest priority. — [S1]

> In other words, our strategy was to prioritize data integrity over site usability and time to recovery. — [S1]

**Degrading the site to protect data (23:19)**
> It was clear through querying the state of the database clusters that we needed to stop running jobs that write metadata about things like pushes. We made an explicit choice to partially degrade site usability by pausing webhook delivery and GitHub Pages builds instead of jeopardizing data we had already received from users. — [S1]

> Out of an abundance of caution we have taken steps to ensure the integrity of your data, including pausing webhook events and other internal processing systems. — [S2]

**Backups: how often, where, how big, how long**
> While MySQL data backups occur every four hours and are retained for many years, the backups are stored remotely in a public cloud blob storage service. The time required to restore multiple terabytes of backup data caused the process to take hours. A significant portion of the time was consumed transferring the data from the remote backup service. The process to decompress, checksum, prepare, and load large backup files onto newly provisioned MySQL servers took the majority of time. — [S1]

> This procedure is tested daily at minimum, so the recovery time frame was well understood, however until this incident we have never needed to fully rebuild an entire cluster from backup and had instead been able to rely on other strategies such as delayed replicas. — [S1]

Data sizes: "multiple terabytes" restored in total; clusters range "from hundreds of gigabytes to nearly five terabytes" (§3). S1 gives no per-cluster restore times.
**Derived hours:** restores were running by 00:41; "Several clusters" were done by 06:51 (about 6 h 10 min); all primaries were back in the East by 11:12 (about 10 h 31 min).

**Speeding it up**
> Our teams had identified ways to restore directly from the West Coast to overcome throughput restrictions caused by downloading from off-site storage — [S1]

**Replication catch-up, and why the estimates were wrong**
> This estimate was linearly interpolated from the replication telemetry we had available — [S1]

> In reality, the time required for replication to catch up had adhered to a power decay function instead of a linear trajectory. Due to increased write load on our database clusters as users woke up and began their workday in Europe and the US, the recovery process took longer than originally estimated. — [S1]

> Reducing the utilization in aggregate across the read replicas allowed replication to catch up. — [S1] (13:15, after adding replicas in the US East public cloud)

**Backlogs (16:45)**
> During this phase of the recovery, we had to balance the increased load represented by the backlog, potentially overloading our ecosystem partners with notifications, and getting our services back to 100% as quickly as possible. There were over five million hook events and 80 thousand Pages builds queued. — [S1]

> we processed ~200,000 webhook payloads that had outlived an internal TTL and were dropped. — [S1]

> To avoid further eroding the reliability of our status updates, we remained in degraded status until we had completed processing the entire backlog of data and ensured that our services had clearly settled back into normal performance levels. — [S1]

Recovery diagram steps [S1-img], verbatim including its spelling:
1. "Fail forward"
2. "Database restore from backups"
3. "Synchronize data across all nodes"
4. "Fail back", noted as "Manual failover"
5. "Churn though backlogs" (sic), noted as "A race against incoming traffic, serving capacity, and not DoSing partners"

Then "STATUS YELLOW" with the note "Service restored but monitored during playback", "STATUS GREEN", and step 6, "Manual follow up and restoration of missing data", noted as "This work is still in progress".
> Overview of recovery plan was to fail forward, synchronize, fall back, then churn through backlogs before returning to green. — [S1 alt text]

**Why it took so long** (each reason as S1 gives it): restores came from remote blob storage ("A significant portion of the time was consumed transferring the data"); decompress, checksum, prepare and load "took the majority of time"; a whole cluster had never been rebuilt from backup before; replication catch-up followed "a power decay function instead of a linear trajectory"; write load rose as Europe and the US started work; the replicas were overloaded until more were added; and the backlog was processed under the "degraded" status, slowed by the TTL drop.

---

## 6. What GitHub said it would change

> Adjust the configuration of Orchestrator to prevent the promotion of database primaries across regional boundaries. Orchestrator’s actions behaved as configured, despite our application tier being unable to support this topology change. — [S1]

> This was emergent behavior of the system given that we hadn’t previously seen an internal network partition of this magnitude. — [S1]

> We have accelerated our migration to a new status reporting mechanism that will provide a richer forum for us to talk about active incidents in crisper and clearer language. While many portions of GitHub were available throughout the incident, we were only able to set our status to green, yellow, and red. — [S1]

> and in the future will be displaying the different components of the platform so you know the status of each service. — [S1]

> In the weeks prior to this incident, we had started a company-wide engineering initiative to support serving GitHub traffic from multiple data centers in an active/active/active design. This project has the goal of supporting N+1 redundancy at the facility level. The goal of that work is to tolerate the full failure of a single data center failure without user impact. — [S1]

> This incident has added urgency to the initiative. — [S1]

(Correction to the brief: S1 says "active/active/active", not "active/active". The project predates the incident.)

> We will take a more proactive stance in testing our assumptions. — [S1]

> To bolster those efforts, we will also begin a systemic practice of validating failure scenarios before they have a chance to affect you. This work will involve future investment in fault injection and chaos engineering tooling at GitHub. — [S1]

> We have learned that tighter operational controls or improved response times are insufficient safeguards for site reliability within a system of services as complicated as ours. — [S1]

Data reconciliation and communication:
> During our recovery, we captured the MySQL binary logs containing the writes we took in our primary site that were not replicated to our West Coast site from each affected cluster. — [S1]

> We intended to send this communication out much sooner and will be ensuring we can publish updates in the future under these constraints. — [S1]

**Not stated:** dates or deadlines for any of these changes; whether the Orchestrator change had already been made when S1 was published (S1 says "Adjust", a plan).

---

## 7. What S1 says it does not know, or leaves open

> We are currently performing an analysis on these logs and determining which writes can be automatically reconciled and which will require outreach to users. — [S1]

> our analysis has already determined a category of writes that have since been repeated by the user and successfully persisted. — [S1]

> As we continue to work through an extensive post-incident analysis process internally, we expect to identify even more work that needs to happen. — [S1]

> In retrospect, our estimates did not factor in all variables. — [S1]

> We will continue to analyze this event for opportunities to serve you better and earn the trust you place in us. — [S1]

Step 6 of the recovery diagram reads "This work is still in progress" [S1-img].

**Left out of S1, and not found elsewhere (unverified/unknown):**
- How the reconciliation ended (how many writes, how many users contacted). I found no later GitHub post on it.
- The exact length of the East-only write window ("brief", "several seconds", "a few seconds").
- The total number of unreplicated writes (954 is one cluster).
- The number of affected clusters, and the total data restored beyond "multiple terabytes".
- Round-trip times beyond the diagram's "Latency 60ms".
- Request timeouts and error rates.
- The webhook TTL value, and whether the ~200,000 dropped payloads were ever redelivered.
- How many read replicas were added in the public cloud.
- Why the app tier was not moved to the West instead. A Hacker News reader asked this (SEC-HN1); S1 does not address it.

---

## 8. Discrepancies and corrections to the brief

1. **24 h 11 min**: confirmed. **43 seconds**: confirmed. **100G optical equipment**: confirmed ("failing 100G optical equipment").
2. **"active/active"** should be **"active/active/active"**.
3. **Preliminary post date:** you remembered 2018-10-22. S1 says it went out at 07:46 UTC on 22 Oct, and the status page linked it at 08:19 UTC on 22 Oct. The blog itself shows "October 21, 2018", and its URL slug is `2018-10-21-...`. Use 22 Oct 07:46 UTC.
4. **"nearly 40 minutes" vs. the clock:** that sentence sits under the 23:13 heading, but 22:52 to 23:13 is only 21 minutes. The next paragraph says "30+ minutes". S1 does not explain the gap. In the exercise, give it as a range of 30 to 40 minutes, credited to GitHub, and don't attach it to 23:13.
5. **End time:** S1 and the status page say 23:03 UTC; S3 says "23:00 UTC".
6. **Red to yellow:** S1 gives no time for the change. The status page shows "major" until 18:26:41 and "minor" from 18:40:20.
7. **Latency:** there is no round-trip figure in the text. "Latency 60ms" appears only in the diagrams, without saying one-way or round trip.
8. **SEC-REG errors (secondary; do not use as a source):** it says "By 6am on October 22, East Coast data restoration was finished" (S1: "Several clusters" by 06:51, larger ones "still restoring"). It says "GitHub has reconfigured Orchestrator" (S1 states a plan: "Adjust the configuration..."). It says statuses were "green/orange/red" (S1: "green, yellow, and red"). And it says "only a few thousand events at most", which is its own extrapolation; S1 gives no total. It also attributes the "60 ms" to "cross-country latency", which matches the diagram label.
9. **SEC-HN1 (secondary):** keyword searches turned up no comment from an identified GitHub employee with new facts. One comment (user terom) quotes S7's 500 ms semi-sync timeout. I checked that against S7 directly (§3).

---

## 9. My suggestion, not from the source: mapping to the simulator

**Best single moment: 22:52 to 23:13 on 21 October, when the primary moved across the country.** It uses the features you listed and carries S1's main lesson ("prevent the promotion of database primaries across regional boundaries"):
- **Regions and zones:** East region with zones `hub-east` and `dc-east`; West region with zone `dc-west`. Cross-region network time is 60 ms per call (the diagram label; the source doesn't say one-way or round trip, so treat it as a setting). Network time between zones in a region is small.
- **Starting design** (the post-failover state): load balancer with health checks → app servers in `dc-east` → MySQL **primary in `dc-west`**, read replicas in `dc-east` taking most reads. Each page makes several writes one after another (my assumption; S1 gives no count) with a per-call timeout. So five writes × 60 ms already costs 300 ms before any work, and pages time out: "unusable for many users".
- **Fault during the 60 s run:** a 43 s partition on `dc-east`. Calls across its border are lost, and callers wait until their timeout.
- **To pass:** keep the primary in the same region as the app tier (East), with a standby/replica in the same region. West holds read-only replicas, never the write target. Use short per-call timeouts with few retries, so the partition costs about 43 s of failed writes and then the system recovers. It must not leave writes going across the country. Judge it on p95 under the timeout outside the fault window, and on full recovery within a few seconds after the 43 s.
- **Caveat:** the simulator has no automatic failover, so the exercise teaches the *outcome* (cross-region primary = slow site), not the Orchestrator/Raft decision itself.

**Runner-up (queues):** the 16:45 backlog. Webhooks were paused, leaving more than five million hook events and 80 thousand Pages builds queued, and ~200,000 webhooks were dropped for outliving a TTL. It maps to queue capacity plus workers. But the source's loss came from message *age* (TTL), not capacity overflow. A faithful version needs a maximum message age in the queue model.

---

## Method (how the quotes were checked)

Saved source text: S1 article text and alt texts; S2; S3; S4 (Wayback status page); S5 (githubstatus.com); S7; The Register. A script took every `>` line in this file, removed the trailing source tag, normalized curly quotes and whitespace, split at `…`, and checked that each piece appears in the tagged source's text. Diagram text ([S1-img]) cannot be checked this way; I transcribed it from the images.
