from __future__ import annotations

import random
from dataclasses import dataclass, field
from typing import Any

import networkx as nx


@dataclass
class AccountNode:
    account_id: str
    label: str
    account_age_days: int
    device_id: str
    risk_history_score: float
    is_merchant: bool = False
    transaction_count: int = 0
    incoming_volume: float = 0.0
    outgoing_volume: float = 0.0
    unique_senders: int = 0
    unique_recipients: int = 0
    pass_through_ratio: float = 0.0
    velocity_per_day: float = 0.0
    layering_depth: int = 0
    shared_device_accounts: list[str] = field(default_factory=list)
    risk_score: float = 0.0
    risk_tier: str = "NORMAL"  # NORMAL, WATCHLIST, HIGH_RISK
    reasons: list[str] = field(default_factory=list)


class KinesisGraphEngine:
    """NetworkX-powered financial account network intelligence engine."""

    def __init__(self, seed: int = 42, num_accounts: int = 220) -> None:
        self.seed = seed
        self.num_accounts = num_accounts
        self.graph = nx.DiGraph()
        self.accounts: dict[str, AccountNode] = {}
        self._build_synthetic_network()
        self._compute_metrics_and_risk()

    def _build_synthetic_network(self) -> None:
        rng = random.Random(self.seed)

        # 1. Create 220 synthetic accounts
        for i in range(1, self.num_accounts + 1):
            acc_id = f"ACC-{i:04d}"
            if i <= 175:
                # Normal retail accounts
                age = rng.randint(180, 2400)
                device = f"DEV-{i:04d}"
                hist = round(rng.uniform(0.0, 0.12), 2)
                is_merch = False
                label = f"Retail User {i}"
            elif i <= 195:
                # Legitimate high-volume merchants (should NOT be flagged as mules)
                age = rng.randint(400, 3000)
                device = f"DEV-M-{i:04d}"
                hist = round(rng.uniform(0.0, 0.08), 2)
                is_merch = True
                label = f"Merchant {i - 175}"
            else:
                # Potential mule / layering accounts in 3 clusters
                cluster_idx = (i - 196) // 8
                age = rng.randint(3, 45)
                # Shared devices within mule clusters
                device = f"DEV-SHARED-{cluster_idx}-{(i % 3)}"
                hist = round(rng.uniform(0.35, 0.75), 2)
                is_merch = False
                label = f"Account {i} (Cluster {cluster_idx + 1})"

            node = AccountNode(
                account_id=acc_id,
                label=label,
                account_age_days=age,
                device_id=device,
                risk_history_score=hist,
                is_merchant=is_merch,
            )
            self.accounts[acc_id] = node
            self.graph.add_node(acc_id, data=node)

        # 2. Normal retail & merchant transactions
        normal_ids = [f"ACC-{i:04d}" for i in range(1, 176)]
        merchant_ids = [f"ACC-{i:04d}" for i in range(176, 196)]

        for src in normal_ids:
            # 2-4 outgoing transfers to other normal users or merchants
            targets = rng.sample(normal_ids + merchant_ids, k=rng.randint(2, 4))
            for dst in targets:
                if src != dst:
                    amt = round(rng.uniform(250, 8500), 2)
                    self._add_tx(src, dst, amt, rng.randint(1, 30))

        # 3. Coordinated mule clusters (high fan-in, high pass-through, layering)
        for c in range(3):
            base = 196 + c * 8
            cluster_accs = [f"ACC-{i:04d}" for i in range(base, min(base + 8, self.num_accounts + 1))]
            if len(cluster_accs) < 4:
                continue
            entry_mule = cluster_accs[0]
            aggregator = cluster_accs[1]
            exit_node = cluster_accs[-1]

            # High fan-in from victims/normal accounts into entry_mule
            victims = rng.sample(normal_ids, k=10)
            for v in victims:
                self._add_tx(v, entry_mule, round(rng.uniform(12000, 48000), 2), 1)

            # Rapid pass-through layering chain
            for idx in range(len(cluster_accs) - 1):
                amt = round(rng.uniform(35000, 95000), 2)
                self._add_tx(cluster_accs[idx], cluster_accs[idx + 1], amt, 1)

            # Cross-links inside cluster
            self._add_tx(entry_mule, aggregator, 62000.0, 1)
            self._add_tx(aggregator, exit_node, 58000.0, 1)

    def _add_tx(self, src: str, dst: str, amount: float, days_ago: int) -> None:
        if self.graph.has_edge(src, dst):
            self.graph[src][dst]["amount"] += amount
            self.graph[src][dst]["count"] += 1
        else:
            self.graph.add_edge(src, dst, amount=amount, count=1, days_ago=days_ago)

    def _compute_metrics_and_risk(self) -> None:
        device_map: dict[str, list[str]] = {}
        for acc_id, acc in self.accounts.items():
            device_map.setdefault(acc.device_id, []).append(acc_id)

        for acc_id, acc in self.accounts.items():
            in_edges = list(self.graph.in_edges(acc_id, data=True))
            out_edges = list(self.graph.out_edges(acc_id, data=True))

            acc.unique_senders = len(in_edges)
            acc.unique_recipients = len(out_edges)
            acc.incoming_volume = round(sum(d["amount"] for _, _, d in in_edges), 2)
            acc.outgoing_volume = round(sum(d["amount"] for _, _, d in out_edges), 2)
            acc.transaction_count = sum(d["count"] for _, _, d in in_edges) + sum(
                d["count"] for _, _, d in out_edges
            )
            acc.pass_through_ratio = (
                round(min(acc.outgoing_volume / acc.incoming_volume, 1.5), 3)
                if acc.incoming_volume > 0
                else 0.0
            )
            acc.velocity_per_day = round(
                acc.transaction_count / max(acc.account_age_days, 1), 3
            )
            acc.shared_device_accounts = [
                other for other in device_map.get(acc.device_id, []) if other != acc_id
            ]

            # Intrinsic risk scoring (does NOT flag merchants just for high tx count)
            score = acc.risk_history_score * 0.35
            reasons: list[str] = []

            if acc.unique_senders >= 6 and acc.pass_through_ratio >= 0.75 and not acc.is_merchant:
                score += 0.35
                reasons.append(
                    f"High fan-in ({acc.unique_senders} senders) with high pass-through ratio ({acc.pass_through_ratio:.2f})"
                )

            if len(acc.shared_device_accounts) >= 1:
                score += 0.25
                reasons.append(
                    f"Shared device ({acc.device_id}) across {len(acc.shared_device_accounts) + 1} accounts"
                )

            if acc.account_age_days <= 45 and acc.incoming_volume >= 30000:
                score += 0.20
                reasons.append(
                    f"New account ({acc.account_age_days}d) with high volume ({acc.incoming_volume:,.0f})"
                )

            if acc.velocity_per_day >= 0.5 and not acc.is_merchant:
                score += 0.15
                reasons.append(f"Elevated transaction velocity ({acc.velocity_per_day}/day)")

            acc.risk_score = round(min(score, 1.0), 3)
            acc.reasons = reasons

        # Damped risk propagation (1-hop & 2-hop with decay, capped at 1.0)
        base_scores = {k: v.risk_score for k, v in self.accounts.items()}
        for acc_id, acc in self.accounts.items():
            neighbor_risks = [
                base_scores[n]
                for n in set(self.graph.predecessors(acc_id)) | set(self.graph.successors(acc_id))
                if base_scores[n] >= 0.65
            ]
            if neighbor_risks and not acc.is_merchant:
                prop = max(neighbor_risks) * 0.25
                acc.risk_score = round(min(acc.risk_score + prop, 1.0), 3)
                if prop >= 0.15:
                    acc.reasons.append("Connected to high-risk mule cluster (damped propagation)")

            if acc.risk_score >= 0.65:
                acc.risk_tier = "HIGH_RISK"
            elif acc.risk_score >= 0.35:
                acc.risk_tier = "WATCHLIST"
            else:
                acc.risk_tier = "NORMAL"

    def get_overview(self) -> dict[str, Any]:
        high_risk = [a for a in self.accounts.values() if a.risk_tier == "HIGH_RISK"]
        watchlist = [a for a in self.accounts.values() if a.risk_tier == "WATCHLIST"]
        components = nx.number_weakly_connected_components(self.graph)
        return {
            "total_accounts": len(self.accounts),
            "total_edges": self.graph.number_of_edges(),
            "connected_components": components,
            "high_risk_count": len(high_risk),
            "watchlist_count": len(watchlist),
            "normal_count": len(self.accounts) - len(high_risk) - len(watchlist),
            "top_flagged_accounts": [
                self._serialize_account(a)
                for a in sorted(high_risk, key=lambda x: x.risk_score, reverse=True)[:10]
            ],
            "is_synthetic_demo": True,
        }

    def get_account(self, account_id: str) -> dict[str, Any] | None:
        acc = self.accounts.get(account_id)
        if not acc:
            return None
        incoming = [
            {"from": u, "amount": d["amount"], "count": d["count"]}
            for u, _, d in self.graph.in_edges(account_id, data=True)
        ]
        outgoing = [
            {"to": v, "amount": d["amount"], "count": d["count"]}
            for _, v, d in self.graph.out_edges(account_id, data=True)
        ]
        return {
            **self._serialize_account(acc),
            "incoming_transfers": incoming,
            "outgoing_transfers": outgoing,
        }

    def get_cluster(self, account_id: str, max_nodes: int = 35) -> dict[str, Any] | None:
        if account_id not in self.accounts:
            return None
        undirected = self.graph.to_undirected()
        bfs_nodes = list(nx.bfs_tree(undirected, account_id, depth_limit=2).nodes())[:max_nodes]
        sub = self.graph.subgraph(bfs_nodes)
        nodes = [self._serialize_account(self.accounts[n]) for n in sub.nodes()]
        edges = [
            {"source": u, "target": v, "amount": d["amount"], "count": d["count"]}
            for u, v, d in sub.edges(data=True)
        ]
        return {
            "center_account_id": account_id,
            "nodes": nodes,
            "edges": edges,
        }

    def analyze_path(self, source_id: str, target_id: str) -> dict[str, Any]:
        if source_id not in self.accounts or target_id not in self.accounts:
            return {"found": False, "path": [], "message": "Account not found"}
        try:
            path = nx.shortest_path(self.graph, source=source_id, target=target_id)
            return {
                "found": True,
                "path": path,
                "hops": len(path) - 1,
                "message": f"Transaction path found in {len(path) - 1} hops",
            }
        except nx.NetworkXNoPath:
            return {"found": False, "path": [], "hops": 0, "message": "No directed path"}

    @staticmethod
    def _serialize_account(acc: AccountNode) -> dict[str, Any]:
        return {
            "account_id": acc.account_id,
            "label": acc.label,
            "account_age_days": acc.account_age_days,
            "device_id": acc.device_id,
            "is_merchant": acc.is_merchant,
            "transaction_count": acc.transaction_count,
            "incoming_volume": acc.incoming_volume,
            "outgoing_volume": acc.outgoing_volume,
            "unique_senders": acc.unique_senders,
            "unique_recipients": acc.unique_recipients,
            "pass_through_ratio": acc.pass_through_ratio,
            "velocity_per_day": acc.velocity_per_day,
            "shared_device_accounts": acc.shared_device_accounts,
            "risk_score": acc.risk_score,
            "risk_tier": acc.risk_tier,
            "reasons": acc.reasons,
        }


_engine_instance: KinesisGraphEngine | None = None


def get_kinesis_engine() -> KinesisGraphEngine:
    global _engine_instance
    if _engine_instance is None:
        _engine_instance = KinesisGraphEngine()
    return _engine_instance
