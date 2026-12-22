import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import * as v from "valibot";
import { DailyPlayers, RankedBars, StageFunnel } from "../components/charts";
import { RangePicker } from "../components/RangePicker";
import { Empty, Stat, formatTime } from "../components/Stat";
import { Game, overviewQuery } from "../data";
import { DUNDER_QUEST, gameName, gameUnit } from "../games";

export const Route = createFileRoute("/")({
  validateSearch: v.object({ game: v.optional(Game, DUNDER_QUEST) }),
  loaderDeps: ({ search }) => ({ game: search.game, days: search.days }),
  loader: ({ context, deps }) => context.queryClient.ensureQueryData(overviewQuery(deps.game, deps.days)),
  component: Overview,
});

function Overview() {
  const { game, days } = Route.useSearch();
  const { data } = useSuspenseQuery(overviewQuery(game, days));
  const { totals, stages } = data;
  const deaths = stages.reduce((sum, s) => sum + s.deaths, 0);
  const finished = stages.at(-1)?.cleared ?? 0;
  const [one, many] = gameUnit(game);
  // Only Dunder Quest reports deaths, and has a page per stage.
  const dunder = game === DUNDER_QUEST;

  return (
    <>
      <div className="title-row">
        <h1>Overview</h1>
        <RangePicker />
      </div>

      <section className="card">
        <h2>Every game</h2>
        <p className="hint">Players in each game; pick one to see it below. One browser is one player across all the games but Dunder Quest, which counts its own.</p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Game</th>
                <th className="num">Opened it</th>
                <th className="num">Started a level</th>
                <th className="num">Cleared one</th>
                <th className="num">Finished</th>
                <th className="num">Sessions</th>
              </tr>
            </thead>
            <tbody>
              {data.games.map((g) => (
                <tr key={g.game}>
                  <td>
                    <Link to="/" search={{ days, game: g.game }} resetScroll={false} aria-current={g.game === game ? "true" : undefined}>
                      {g.game === game ? <strong>{g.name}</strong> : g.name}
                    </Link>
                  </td>
                  <td className="num">{g.players}</td>
                  <td className="num">{g.started}</td>
                  <td className="num">{g.cleared}</td>
                  <td className="num">{g.finished}</td>
                  <td className="num">{g.sessions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <h2>{gameName(game)}</h2>

      <section className="stats">
        <Stat label="Players" value={totals.players} />
        <Stat label="Sessions" value={totals.sessions} />
        <Stat label="Finished the game" value={finished} note={`${pct(finished, totals.players)} of players`} />
        {dunder ? <Stat label="Deaths" value={deaths} /> : null}
      </section>

      {totals.events === 0 ? (
        <Empty>No events in this window yet. Play it on dunderquest.com with stats switched on and they show up here.</Empty>
      ) : (
        <>
          <section className="card">
            <h2>Players per day</h2>
            <DailyPlayers rows={data.daily} />
          </section>

          <section className="card">
            <h2>Where players drop off</h2>
            <p className="hint">Grey: players who started the {one}. Orange: players who cleared it.</p>
            <StageFunnel rows={stages} />
          </section>

          <section className="card">
            <h2 className="unit">{many}</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="unit">{one}</th>
                    <th className="num">Started</th>
                    <th className="num">Cleared</th>
                    <th className="num">Clear rate</th>
                    {dunder ? <th className="num">Deaths per clear</th> : null}
                    <th className="num">Median time</th>
                    <th className="num">Left early</th>
                  </tr>
                </thead>
                <tbody>
                  {stages.map((s) => (
                    <tr key={s.stage}>
                      <td>
                        {dunder ? (
                          <Link to="/stages/$stage" params={{ stage: s.stage }} search={{ days }}>
                            {s.stage}. {s.name}
                          </Link>
                        ) : (
                          `${s.stage}. ${s.name}`
                        )}
                        <div className="sub">{s.topic}</div>
                      </td>
                      <td className="num">{s.started}</td>
                      <td className="num">{s.cleared}</td>
                      <td className="num">{pct(s.cleared, s.started)}</td>
                      {dunder ? <td className="num">{s.clears ? (s.deaths / s.clears).toFixed(1) : "—"}</td> : null}
                      <td className="num">{formatTime(s.medianTime)}</td>
                      <td className="num">{s.quits}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {data.platforms.length > 0 ? (
            <section className="card">
              <h2>Platforms</h2>
              <RankedBars
                rows={data.platforms.map((p) => ({ name: p.platform, value: p.players }))}
                label="Players"
                ariaLabel="Players by platform"
              />
            </section>
          ) : null}
        </>
      )}
    </>
  );
}

function pct(part: number, whole: number): string {
  return whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—";
}
