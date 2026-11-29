<?php
declare(strict_types=1);

/**
 * hi-keys: Inoreader-style keyboard shortcuts for FreshRSS.
 * The script listens before FreshRSS and only takes the keys it handles,
 * so every other FreshRSS shortcut keeps working.
 */
final class HiKeysExtension extends Minz_Extension {
	public const ARROW_MODES = ['smart', 'nav', 'scroll'];

	#[\Override]
	public function init(): void {
		parent::init();
		$this->registerTranslates();
		$this->registerHook(Minz_HookType::JsVars, [$this, 'jsVars']);
		Minz_View::appendStyle($this->getFileUrl('hi-keys.css'));
		Minz_View::appendScript($this->getFileUrl('hi-keys.js'), cond: false, defer: true, async: false);
	}

	/** What the up and down arrows do: smart (scroll the open article, then move on), nav or scroll. */
	public function arrowMode(): string {
		$mode = $this->getUserConfigurationString('arrows') ?? 'smart';
		return in_array($mode, self::ARROW_MODES, true) ? $mode : 'smart';
	}

	/** Space on the last article goes to the next feed with unread articles. */
	public function spaceNextFeed(): bool {
		return $this->getUserConfigurationBool('space_feed') ?? true;
	}

	/**
	 * Shortcut table shown in the help panel and on the settings page.
	 * Each row lists combinations; a combination is keys pressed together, or one after the other when seq is true.
	 * @return list<array{title:string,rows:list<array{keys:list<list<string>>,seq:bool,label:string}>}>
	 */
	public function shortcutTable(): array {
		$k = static fn (string $name): string => _t('ext.hi_keys.key.' . $name);
		$shift = $k('shift');
		$groups = [
			'nav' => [
				'next' => [['j'], [$k('space')], ['↓']],
				'prev' => [['k'], [$shift, $k('space')], ['↑']],
				'sel_next' => [['n'], [$shift, '↓']],
				'sel_prev' => [['p'], [$shift, '↑']],
				'toggle' => [['o'], [$k('enter')]],
				'original' => [['v'], ['b']],
				'translate' => [['q']],
				'share' => [['e']],
				'labels' => [['t']],
			],
			'read' => [
				'read' => [['m']],
				'read_all' => [[$shift, 'A']],
				'read_below' => [[$shift, 'M']],
				'read_above' => [[$k('ctrl'), 'M']],
			],
			'views' => [
				'view_normal' => [['1']],
				'view_reader' => [['2']],
				'view_global' => [['3']],
				'unread_only' => [[$shift, '1']],
				'show_all' => [[$shift, '2']],
				'font_up' => [['='], ['+']],
				'font_down' => [['-']],
				'font_reset' => [['0']],
			],
			'sidebar' => [
				'feed_next_unread' => [['→']],
				'feed_next' => [[$shift, 'J']],
				'feed_prev' => [[$shift, 'K'], ['←']],
				'hl_next' => [[$shift, 'N']],
				'hl_prev' => [[$shift, 'P']],
				'hl_open' => [[$shift, 'O']],
				'hl_fold' => [[$shift, 'X']],
				'hl_expand' => [[$shift, '→']],
				'hl_collapse' => [[$shift, '←']],
			],
			'go' => [
				'go_all' => [['g', 'a']],
				'go_starred' => [['g', 's']],
				'go_important' => [['g', 'i']],
				'quick' => [['.']],
				'add' => [['a']],
				'search' => [['/']],
				'refresh' => [['r']],
				'help' => [['h'], ['?']],
				'close' => [[$k('esc')]],
			],
		];
		$table = [];
		foreach ($groups as $group => $rows) {
			$list = [];
			foreach ($rows as $id => $keys) {
				$list[] = ['keys' => $keys, 'seq' => str_starts_with($id, 'go_'), 'label' => _t('ext.hi_keys.do.' . $id)];
			}
			$table[] = ['title' => _t('ext.hi_keys.group.' . $group), 'rows' => $list];
		}
		return $table;
	}

	/**
	 * @param array<string,mixed> $vars
	 * @return array<string,mixed>
	 */
	public function jsVars(array $vars): array {
		$vars['hi_keys'] = [
			'arrows' => $this->arrowMode(),
			'spaceFeed' => $this->spaceNextFeed(),
			'addUrl' => _url('subscription', 'add'),
			'table' => $this->shortcutTable(),
			'i18n' => [
				'help_title' => _t('ext.hi_keys.js.help_title'),
				'help_native' => _t('ext.hi_keys.js.help_native'),
				'then' => _t('ext.hi_keys.js.then'),
				'or' => _t('ext.hi_keys.js.or'),
				'close' => _t('ext.hi_keys.js.close'),
				'quick_title' => _t('ext.hi_keys.js.quick_title'),
				'quick_placeholder' => _t('ext.hi_keys.js.quick_placeholder'),
				'quick_empty' => _t('ext.hi_keys.js.quick_empty'),
				'pending_g' => _t('ext.hi_keys.js.pending_g'),
				'font' => _t('ext.hi_keys.js.font'),
				'no_translate' => _t('ext.hi_keys.js.no_translate'),
			],
		];
		return $vars;
	}

	#[\Override]
	public function handleConfigureAction(): void {
		parent::handleConfigureAction();
		if (!Minz_Request::isPost()) {
			return;
		}
		if (!FreshRSS_Auth::isCsrfOk()) {
			Minz_Error::error(403);
			return;
		}
		$mode = Minz_Request::paramString('arrows');
		$this->setUserConfigurationValue('arrows', in_array($mode, self::ARROW_MODES, true) ? $mode : 'smart');
		$this->setUserConfigurationValue('space_feed', Minz_Request::paramBoolean('space_feed'));
		Minz_Request::setGoodNotification(_t('ext.hi_keys.notif.saved'));
	}
}
