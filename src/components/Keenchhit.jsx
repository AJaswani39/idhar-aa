import { useState } from "react";
import { COMMUNITIES, sortThreads } from "../engine/intranet";
import { getCommunityContext } from "../coneverse/knowledge";
import { communityAvailable, depthLimit, getThread, karmaFor, listThreads, NEW_POST, OPERATOR_PAGE, ROOT_PAGE,
  threadComments, threadLocked } from "../engine/keenchhit";
import CosmicMessage from "./CosmicMessage";
import "./Keenchhit.css";

const EMPTY = { posts: {}, comments: {}, drafts: {}, saved: [], hidden: [], votes: {}, notifications: [], jobs: {}, pending: [] };

function Link({ to, open, children }) {
  return <button type="button" className="intranet-link" onClick={() => open(to)}>{children}</button>;
}

function CommunityInfo({ community, chapter }) {
  const record = getCommunityContext(community);
  return <details>
    <summary>Community rules and contributors</summary>
    <p>{record.description} · {record.tone}</p>
    <ul>{record.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    <p>Topics · {record.topics.join(", ")}</p>
    <p>Contributors · {record.contributors.join(", ")}</p>
    <p>Moderation · {record.moderators.join(", ")}</p>
    {!communityAvailable(community, chapter) && <p>Read-only at this stage of the run.</p>}
  </details>;
}

function Votes({ score, vote, onVote, comment = false }) {
  return <div className="intranet-votes" aria-label={comment ? "Comment votes" : "Post votes"}>
    {onVote && <button type="button" aria-label={comment ? "Upvote comment" : "Upvote"} aria-pressed={vote === 1} onClick={() => onVote(1)}>▲</button>}
    <output aria-label={comment ? "Comment score" : "Post score"}>{score + vote}</output>
    {onVote && <button type="button" aria-label={comment ? "Downvote comment" : "Downvote"} aria-pressed={vote === -1} onClick={() => onVote(-1)}>▼</button>}
  </div>;
}

function PostControls({ post, browser, send, state, social }) {
  const vote = post.owner ? state.votes[post.url] ?? 0 : browser.votes[post.url] ?? 0;
  const saved = post.owner ? state.saved.includes(post.url) : browser.saved.includes(post.url);
  return <div className="keenchhit-actions">
    <Votes score={post.score} vote={vote} onVote={post.owner || post.deleted ? undefined :
      (value) => send({ type: "vote", url: post.url, value })} />
    {!post.deleted && <button type="button" aria-pressed={saved} onClick={() => {
      if (post.owner) social?.toggle("saved", post.url);
      else {
        send({ type: "bookmark", url: post.url });
        if (!saved) social?.savedHistorical(post.url);
      }
    }}>{saved ? "Saved post" : "Save post"}</button>}
    {social && !post.deleted && <button type="button" aria-pressed={state.hidden.includes(post.url)}
      onClick={() => social.toggle("hidden", post.url)}>{state.hidden.includes(post.url) ? "Unhide discussion" : "Hide discussion"}</button>}
  </div>;
}

function PostEditor({ mode, post, initialCommunity, initialDraft, access, social, open, close }) {
  const [community, setCommunity] = useState(post?.community ?? initialCommunity ?? "ConeOS");
  const [title, setTitle] = useState(post?.title ?? initialDraft?.title ?? "");
  const [body, setBody] = useState(post?.body ?? initialDraft?.body ?? "");
  const [preview, setPreview] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  function submit(event) {
    event.preventDefault();
    if (submitted) return;
    const result = mode === "edit" ? social.editPost(post.url, title, body) : social.publish({ community, title, body });
    if (!result) { setError("Could not save this post. Check its length, community and whether it already exists."); return; }
    setSubmitted(true);
    if (mode === "edit") close();
    else open(result);
  }
  return <form className="keenchhit-editor" onSubmit={submit}>
    <h2>{mode === "edit" ? "Edit post" : "Create a post"}</h2>
    {mode !== "edit" && <label>Community <select aria-label="Post community" value={community} onChange={(event) => setCommunity(event.target.value)}>
      {Object.keys(COMMUNITIES).map((name) => <option key={name} disabled={!communityAvailable(name, access.chapter)}>{name}</option>)}
    </select></label>}
    <label>Post title <input value={title} onChange={(event) => setTitle(event.target.value)} minLength={3} maxLength={100} required /></label>
    <label>Post body <textarea value={body} onChange={(event) => setBody(event.target.value)} maxLength={1200} rows={5} required /></label>
    <div className="keenchhit-actions">
      <button type="button" onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview post"}</button>
      <button type="submit" disabled={submitted}>{mode === "edit" ? "Save changes" : "Submit post"}</button>
      {mode !== "edit" && <button type="button" onClick={() => { social.draft(community, title, body); open(OPERATOR_PAGE); }}>Save draft</button>}
      <button type="button" onClick={close}>Cancel</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {preview && <article className="intranet-post"><small>Preview · u/Operator002 · r/{community}</small><h3>{title}</h3><p>{body}</p></article>}
  </form>;
}

function CommentEditor({ initial = "", label, submit, cancel }) {
  const [body, setBody] = useState(initial);
  const [error, setError] = useState(false);
  return <form className="keenchhit-editor" onSubmit={(event) => {
    event.preventDefault();
    if (!submit(body)) setError(true);
    else setBody("");
  }}>
    <label>{label}<textarea value={body} rows={3} required maxLength={800} onChange={(event) => setBody(event.target.value)} /></label>
    <div className="keenchhit-actions"><button type="submit">{initial ? "Save comment" : "Submit comment"}</button>
      {cancel && <button type="button" onClick={cancel}>Cancel</button>}</div>
    {error && <p role="alert">Could not save the comment. Check the thread, text and reply depth.</p>}
  </form>;
}

function CommentBranch({ node, childrenByParent, state, post, open, social, locked, chapter }) {
  const [collapsed, setCollapsed] = useState(false);
  const [editor, setEditor] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const children = childrenByParent.get(node.id) ?? [];
  const root = node.author === "Instance_0";
  return <li>
    <div className="keenchhit-comment-meta">
      {root && chapter >= 2 ? <Link to={ROOT_PAGE} open={open}>u/Instance_0 · Verified</Link> : <strong>u/{node.author}</strong>}
      {node.time && <time>{node.time} CST</time>}
      {node.edited && !node.deleted && <small>Edited</small>}
      {node.kind && <small>{node.kind === "ai" ? "AI NPC" : "Offline NPC"}</small>}
      {children.length > 0 && <button type="button" aria-expanded={!collapsed}
        onClick={() => setCollapsed(!collapsed)}>{collapsed ? "Expand branch" : "Collapse branch"}</button>}
    </div>
    {!collapsed && <>
      {node.deleted ? <p>[Deleted comment]</p> : root ? <CosmicMessage communication={{ content: node.body, renderedRegister: "betu" }} /> : <p>{node.body}</p>}
      {social && !node.deleted && <div className="keenchhit-actions">
        <Votes comment score={node.score} vote={state.votes[post.url + ":" + node.id] ?? 0}
          onVote={node.owner || post.deleted ? undefined : (value) => social.vote(post.url, node.id, value)} />
        {!locked && node.depth < depthLimit && <button type="button" onClick={() => setEditor("reply")}>Reply</button>}
        {node.owner && !locked && <button type="button" onClick={() => setEditor("edit")}>Edit comment</button>}
        {node.owner && !post.deleted && <button type="button" onClick={() => setConfirm(true)}>Delete comment</button>}
        {confirm && <><button type="button" onClick={() => { social.remove(post.url, node.id); setConfirm(false); }}>Confirm delete comment</button>
          <button type="button" onClick={() => setConfirm(false)}>Keep comment</button></>}
      </div>}
      {!locked && editor === "reply" && <CommentEditor label="Reply text" cancel={() => setEditor(null)}
        submit={(body) => { if (!social.comment(post.url, body, node.id)) return false; setEditor(null); return true; }} />}
      {!locked && editor === "edit" && <CommentEditor initial={node.body} label="Edit comment text" cancel={() => setEditor(null)}
        submit={(body) => { if (!social.editComment(post.url, node.id, body)) return false; setEditor(null); return true; }} />}
      {children.length > 0 && <ol className="intranet-comments">{children.map((child) => <CommentBranch key={child.id}
        node={child} childrenByParent={childrenByParent} state={state} post={post} open={open} social={social} locked={locked} chapter={chapter} />)}</ol>}
    </>}
  </li>;
}

function ThreadView({ post, access, state, social, browser, send, open, anomaly, intervention, genuineLock }) {
  const [sort, setSort] = useState("Old");
  const [edit, setEdit] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const raw = threadComments(state, post);
  const order = new Map(raw.map(({ id }, index) => [id, index]));
  const childrenByParent = new Map();
  for (const item of raw) {
    const siblings = childrenByParent.get(item.parentId) ?? [];
    siblings.push(item);
    childrenByParent.set(item.parentId, siblings);
  }
  for (const siblings of childrenByParent.values()) {
    const score = (node) => node.score + (state.votes[post.url + ":" + node.id] ?? 0);
    if (sort === "New") siblings.sort((a,b) => order.get(b.id) - order.get(a.id));
    if (sort === "Top") siblings.sort((a,b) => score(b) - score(a));
  }
  const locked = threadLocked(post, { rootLock: genuineLock || anomaly === "root" }) || !communityAvailable(post.community, access.chapter);
  const pending = state.pending.filter(({ url }) => url === post.url);
  const typing = pending.find(({ comment }) => comment.id === state.typing);
  const generating = Object.values(state.jobs).some(({ url }) => url === post.url);

  return <>
    <p><Link to={"keenchhit.cone/r/" + post.community} open={open}>r/{post.community}</Link> · {post.owner
      ? <Link to={OPERATOR_PAGE} open={open}>u/Operator002</Link> : "u/" + post.author}
      {post.time && " · " + post.time + " CST"}{post.edited && !post.deleted && " · Edited"}</p>
    <h2>{post.title}</h2>
    {(post.notice || genuineLock || anomaly === "root") && <p className="intranet-advisory" role="status">
      {genuineLock || anomaly === "root" ? "THREAD TEMPORARILY LOCKED BY ROOT AUTHORITY" : post.notice}</p>}
    {intervention && <CosmicMessage communication={intervention} />}
    {!post.deleted && (post.author === "Instance_0" ? <CosmicMessage communication={{ content: post.body, renderedRegister: "betu" }} /> : <p className="intranet-article">{post.body}</p>)}
    {!post.deleted && <PostControls post={post} browser={browser} send={send} state={state} social={social} />}
    {post.owner && !post.deleted && social && <div className="keenchhit-actions">
      {!locked && <button type="button" onClick={() => setEdit(!edit)}>Edit post</button>}
      <button type="button" onClick={() => setConfirm(true)}>Delete post</button>
      {confirm && <><button type="button" onClick={() => { social.remove(post.url); setConfirm(false); }}>Confirm delete post</button>
        <button type="button" onClick={() => setConfirm(false)}>Keep post</button></>}
    </div>}
    {edit && !locked && <PostEditor mode="edit" post={post} access={access} social={social} close={() => setEdit(false)} />}
    <h3>Comments</h3>
    <label>Sort comments <select aria-label="Sort comments" value={sort} onChange={(event) => setSort(event.target.value)}>
      {["Old", "New", "Top"].map((mode) => <option key={mode}>{mode}</option>)}
    </select></label>
    {anomaly === "thread" && <div className="intranet-advisory">
      <p><time>PRESESSION · 03:69:420</time> · u/SecondHand</p>
      <p>This reply was here when I opened the parent thread. Can someone check the posting order?</p>
      <p>u/ClockWitness · I checked twice. The reply has the earlier timestamp.</p>
    </div>}
    {social && !locked && <CommentEditor label="New comment" submit={(body) => social.comment(post.url, body)} />}
    {(!locked && (generating || pending.length > 0)) && <p role="status">{typing ? "u/" + typing.comment.author + " is typing…" :
      generating ? "Preparing fictional replies…" : "Fictional replies pending…"}</p>}
    <ol className="intranet-comments">{(childrenByParent.get(null) ?? []).map((node) => <CommentBranch key={node.id}
      node={node} childrenByParent={childrenByParent} state={state} post={post} open={open} social={social} locked={locked} chapter={access.chapter} />)}</ol>
  </>;
}

function Operator({ state, browser, access, open, social }) {
  const all = listThreads(state, access);
  const saved = all.filter(({ url }) => state.saved.includes(url) || browser.saved.includes(url));
  const posts = Object.values(state.posts).filter(({ deleted }) => !deleted);
  const commented = all.flatMap((thread) => (state.comments[thread.url] ?? []).filter(({ owner, deleted }) => owner && !deleted)
    .map((comment) => ({ ...comment, thread })));
  const communities = [...new Set([...posts.map(({ community }) => community), ...commented.map(({ thread }) => thread.community)])];
  return <>
    <h2>Operator002</h2>
    <p>Fictional karma · {karmaFor(state)} · Unread replies and notices · {state.notifications.filter(({ read }) => !read).length}</p>
    <p>Communities · {communities.join(", ") || "No participation yet"}</p>
    <h3>Created posts</h3>
    <ul>{posts.map(({ url, title, time }) => <li key={url}><Link to={url} open={open}>{title}</Link> · {time} CST</li>)}</ul>
    <h3>Comments</h3>
    <ul>{commented.map(({ id, body, time, thread }) => <li key={id}><Link to={thread.url} open={open}>{thread.title}</Link> · {time} CST <p>{body}</p></li>)}</ul>
    <h3>Saved discussions</h3>
    <ul>{saved.map(({ url, title }) => <li key={url}><Link to={url} open={open}>{title}</Link></li>)}</ul>
    <h3>Drafts</h3>
    <ul>{Object.entries(state.drafts).map(([name, { title, time }]) => <li key={name}>
      <Link to={NEW_POST + "/" + name.toLowerCase()} open={open}>{title || "Untitled draft"} · r/{name}</Link> · {time} CST{" "}
      <button type="button" onClick={() => social.discardDraft(name)}>Discard draft</button>
    </li>)}</ul>
    <h3>Hidden discussions</h3>
    <ul>{all.filter(({ url }) => state.hidden.includes(url)).map(({ url, title }) => <li key={url}>
      <Link to={url} open={open}>{title}</Link>{" "}<button type="button" onClick={() => social.toggle("hidden", url)}>Unhide</button>
    </li>)}</ul>
  </>;
}

export default function Keenchhit({ access, url, community, state = EMPTY, social, browser, send, open, anomaly, genuineLock, observedAction, intervention }) {
  const [sort, setSort] = useState("Hot");
  const [filter, setFilter] = useState("");
  const [saved, setSaved] = useState(false);
  const query = filter.trim().toLowerCase();
  const thread = getThread(state, url, access);
  const posts = sortThreads(listThreads(state, access).map((post) => ({ ...post, comments: threadComments(state, post) })), sort, browser.votes)
    .filter((post) => (!community || post.community === community) &&
      (saved ? state.saved.includes(post.url) || browser.saved.includes(post.url) : !state.hidden.includes(post.url)) &&
      (!query || [post.title, post.community, post.author, post.body].some((field) => field.toLowerCase().includes(query))));
  const draftCommunity = Object.keys(COMMUNITIES).find((name) => name.toLowerCase() === url.split("/")[2]);
  return <>
    <nav className="keenchhit-actions" aria-label="Keenchhit">
      <Link to="keenchhit.cone" open={open}>Keenchhit</Link>
      {social && <><Link to={NEW_POST + (community && communityAvailable(community, access.chapter) ? "/" + community.toLowerCase() : "")} open={open}>Create post</Link>
        <Link to={OPERATOR_PAGE} open={open}>Operator profile</Link></>}
    </nav>
    {thread ? <ThreadView post={thread} access={access} state={state} social={social} browser={browser} send={send}
      open={open} anomaly={anomaly} intervention={intervention} genuineLock={genuineLock} />
      : url === OPERATOR_PAGE && social ? <Operator state={state} browser={browser} access={access} open={open} social={social} />
        : url === ROOT_PAGE ? <><h2>Instance 0 · Verified</h2><p>u/Instance_0 · Cosmic Root Authority</p>
          <p>Manifestation interface · mummyjaan.exe</p></>
          : url.startsWith(NEW_POST) && social ? <PostEditor mode="new" initialCommunity={draftCommunity}
            initialDraft={state.drafts[draftCommunity]} access={access} social={social} open={open} close={() => open("keenchhit.cone")} />
            : <>
              <h2>{community ? "r/" + community : "Keenchhit home feed"}</h2>
              {community && <CommunityInfo community={community} chapter={access.chapter} />}
              <details className="intranet-communities"><summary>Communities</summary><ul>
                {Object.entries(COMMUNITIES).map(([name, description]) => <li key={name}>
                  <Link to={"keenchhit.cone/r/" + name} open={open}>r/{name}</Link> <small>{description}</small>
                </li>)}
              </ul></details>
              <div className="intranet-thread-tools">
                <label>Sort posts <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  {["Hot", "New", "Top"].map((name) => <option key={name}>{name}</option>)}
                </select></label>
                <label>Search posts <input type="search" value={filter} onChange={(event) => setFilter(event.target.value)} maxLength={120} /></label>
                <label><input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} /> Saved posts</label>
              </div>
              {community && <p>Community activity · {posts.length} discussions · {posts.reduce((total, post) => total + post.score + (browser.votes[post.url] ?? 0), 0)} net votes</p>}
              {anomaly === "impossible" && !saved && !query && <article className="intranet-post intranet-advisory">
                <small>PRESESSION · ARCHIVED · u/DeskWitness</small><h3>The operator is doing it again</h3>
                <p>{observedAction ?? "The operator just opened the Keenchhit feed."} This copy was archived before their session started.</p>
              </article>}
              {!posts.length && <p>No matching discussions.</p>}
              {posts.map((post) => <article className="intranet-post" key={post.url}>
                <small>r/{post.community} · u/{post.author}{post.notice ? " · " + (post.notice.startsWith("ARCHIVED") ? "Archived" : "Locked") : ""}</small>
                <h3><Link to={post.url} open={open}>{post.title}</Link></h3>
                <p>{post.body}</p><PostControls post={post} browser={browser} send={send} state={state} social={social} />
              </article>)}
            </>}
  </>;
}
